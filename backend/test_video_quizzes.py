"""Automated tests for Video-Based Module Quiz generation, security, grading, retries, and Admin controls."""
import os
import tempfile
import unittest

_tmp_db = tempfile.NamedTemporaryFile(suffix=".db", delete=False)
_tmp_db.close()
os.environ["DATABASE_URL"] = f"sqlite:///{_tmp_db.name}"

from fastapi.testclient import TestClient  # noqa: E402
from app.main import app  # noqa: E402
from app.database import SessionLocal  # noqa: E402
from app.models import ModuleQuiz, StudentProfile  # noqa: E402


class VideoQuizTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.client_ctx = TestClient(app)
        cls.client = cls.client_ctx.__enter__()

        stu = cls.client.post(
            "/api/auth/login",
            json={"email": "student@skillbridge.ai", "password": "Student@123"},
        )
        assert stu.status_code == 200, stu.text
        cls.stu_hdr = {"Authorization": f"Bearer {stu.json()['access_token']}"}
        cls.stu_id = stu.json()["user"]["id"]

        adm = cls.client.post(
            "/api/auth/login",
            json={"email": "admin@skillbridge.ai", "password": "Admin@123"},
        )
        assert adm.status_code == 200, adm.text
        cls.adm_hdr = {"Authorization": f"Bearer {adm.json()['access_token']}"}

    @classmethod
    def tearDownClass(cls):
        cls.client_ctx.__exit__(None, None, None)
        try:
            os.remove(_tmp_db.name)
        except OSError:
            pass

    def test_01_all_30_modules_have_unique_quizzes_and_no_leaked_answers(self):
        res = self.client.get("/api/student/courses", headers=self.stu_hdr)
        self.assertEqual(res.status_code, 200)
        courses = res.json()
        self.assertGreaterEqual(len(courses), 10)

        seen_stems = set()
        module_count = 0
        for c in courses:
            for mod in c["modules"]:
                module_count += 1
                self.assertNotIn("quiz", mod, "Legacy answer-key quiz dict must not leak to students")
                self.assertIn("quiz_summary", mod)
                self.assertGreaterEqual(mod["quiz_summary"]["question_count"], 5)

                qres = self.client.get(
                    f"/api/student/courses/{c['id']}/modules/{mod['id']}/quiz",
                    headers=self.stu_hdr,
                )
                self.assertEqual(qres.status_code, 200, qres.text)
                qdata = qres.json()
                self.assertEqual(qdata["passing_score"], 70)
                self.assertGreaterEqual(len(qdata["questions"]), 5)
                self.assertLessEqual(len(qdata["questions"]), 10)
                for q in qdata["questions"]:
                    self.assertEqual(len(q["options"]), 4)
                    self.assertNotIn("correct_option", q)
                    self.assertNotIn("correct", q)
                    self.assertNotIn("explanation", q)
                    seen_stems.add(q["question"].strip().lower())

        self.assertGreaterEqual(module_count, 30)
        # All 150 seeded questions across 30 modules should be distinct
        self.assertGreaterEqual(len(seen_stems), 150)

    def test_02_fail_retry_pass_and_no_duplicate_completion_credits(self):
        courses = self.client.get("/api/student/courses", headers=self.stu_hdr).json()
        target = courses[2]  # HTML, CSS & Responsive Web Design (not pre-enrolled)
        cid = target["id"]

        self.assertEqual(self.client.post(f"/api/student/courses/{cid}/enroll", headers=self.stu_hdr).status_code, 200)

        # Track video progress so we verify preservation
        self.assertEqual(
            self.client.post(
                f"/api/student/courses/{cid}/lesson/1/video-progress",
                headers=self.stu_hdr,
                json={"watched_seconds": 90.0, "duration_seconds": 180.0},
            ).status_code,
            200,
        )

        # Read server-side ModuleQuiz answer keys ONLY in test assertion to craft guaranteed fail & pass payloads
        with SessionLocal() as db:
            mq_m1 = db.query(ModuleQuiz).filter(ModuleQuiz.course_id == cid, ModuleQuiz.module_id == 1).first()
            mq_m2 = db.query(ModuleQuiz).filter(ModuleQuiz.course_id == cid, ModuleQuiz.module_id == 2).first()
            mq_m3 = db.query(ModuleQuiz).filter(ModuleQuiz.course_id == cid, ModuleQuiz.module_id == 3).first()
            sp_before = db.query(StudentProfile).filter(StudentProfile.user_id == self.stu_id).first()
            readiness_before = sp_before.career_readiness_score

        # 1. Fail module 1 quiz intentionally (pick wrong answer for all 5 questions)
        wrong_answers = {q["id"]: (int(q["correct_option"]) + 1) % 4 for q in mq_m1.questions}
        fail_res = self.client.post(
            f"/api/student/courses/{cid}/modules/1/quiz/submit",
            headers=self.stu_hdr,
            json={"answers": wrong_answers},
        )
        self.assertEqual(fail_res.status_code, 200, fail_res.text)
        fdata = fail_res.json()
        self.assertFalse(fdata["attempt"]["passed"])
        self.assertEqual(fdata["attempt"]["score_percent"], 0)
        self.assertFalse(fdata["module_completed"])
        self.assertEqual(len(fdata["attempt"]["results_detail"]), len(mq_m1.questions))
        self.assertTrue(all(item["explanation"] for item in fdata["attempt"]["results_detail"]))

        # 2. Retry & pass all 3 modules
        for mid, mq in ((1, mq_m1), (2, mq_m2), (3, mq_m3)):
            right_answers = {q["id"]: int(q["correct_option"]) for q in mq.questions}
            pass_res = self.client.post(
                f"/api/student/courses/{cid}/modules/{mid}/quiz/submit",
                headers=self.stu_hdr,
                json={"answers": right_answers},
            )
            self.assertEqual(pass_res.status_code, 200, pass_res.text)
            pdata = pass_res.json()
            self.assertTrue(pdata["attempt"]["passed"])
            self.assertTrue(pdata["module_completed"])

        # Check completion & certificate + readiness boost
        final_courses = self.client.get("/api/student/courses", headers=self.stu_hdr).json()
        done_course = next(c for c in final_courses if c["id"] == cid)
        self.assertTrue(done_course["enrollment"]["completed"])
        self.assertTrue(done_course["enrollment"]["certificate_code"])
        self.assertEqual(done_course["enrollment"]["video_progress"]["1"]["watched_seconds"], 90.0)

        with SessionLocal() as db:
            readiness_after_first = (
                db.query(StudentProfile).filter(StudentProfile.user_id == self.stu_id).first().career_readiness_score
            )
        self.assertEqual(readiness_after_first, min(98, readiness_before + 3))

        # 3. Retake Module 3 quiz again -> must NOT grant duplicate readiness bonus or duplicate lesson entry
        retry_pass = self.client.post(
            f"/api/student/courses/{cid}/modules/3/quiz/submit",
            headers=self.stu_hdr,
            json={"answers": {q["id"]: int(q["correct_option"]) for q in mq_m3.questions}},
        )
        self.assertEqual(retry_pass.status_code, 200)
        self.assertEqual(len(retry_pass.json()["enrollment"]["completed_lessons"]), 3)
        with SessionLocal() as db:
            readiness_after_repeat = (
                db.query(StudentProfile).filter(StudentProfile.user_id == self.stu_id).first().career_readiness_score
            )
        self.assertEqual(readiness_after_repeat, readiness_after_first)

    def test_03_admin_transcript_regeneration_caching_video_change_and_manual_fallback(self):
        # Student cannot access admin quiz endpoints
        self.assertEqual(self.client.get("/api/admin/courses/1/modules/1/quiz", headers=self.stu_hdr).status_code, 403)

        # Changing video URL to a video without accessible captions invalidates stale quiz honestly
        vid_res = self.client.put(
            "/api/admin/courses/5/videos",
            headers=self.adm_hdr,
            json={
                "modules": [
                    {
                        "module_id": 1,
                        "video_url": "https://cdn.example.com/custom-fastapi-intro.mp4",
                        "video_title": "Custom FastAPI Intro",
                    }
                ]
            },
        )
        self.assertEqual(vid_res.status_code, 200, vid_res.text)
        quiz_state = self.client.get("/api/admin/courses/5/modules/1/quiz", headers=self.adm_hdr).json()
        self.assertEqual(quiz_state["status"], "needs_transcript")
        self.assertEqual(quiz_state["questions"], [])

        # Student sees unavailable quiz rather than fabricated questions
        stu_q = self.client.get("/api/student/courses/5/modules/1/quiz", headers=self.stu_hdr).json()
        self.assertEqual(stu_q["status"], "needs_transcript")
        self.assertEqual(stu_q["questions"], [])

        # Admin uploads a timestamped transcript and generates 6 questions
        sample_transcript = (
            "[00:30] FastAPI routes declare Pydantic models to validate JSON request bodies automatically.\n"
            "[01:45] Dependency injection via Depends() supplies database sessions per HTTP request safely.\n"
            "[03:10] BackgroundTasks runs non-blocking email or audit work after sending the HTTP response.\n"
            "[04:25] OAuth2PasswordBearer extracts Bearer JWT tokens cleanly from Authorization headers.\n"
            "[05:50] Returning explicit HTTPException(403) protects admin endpoints from unauthorized roles.\n"
            "[07:05] Enabling OpenAPI docs at /docs lets developers test API contracts interactively."
        )
        gen_res = self.client.post(
            "/api/admin/courses/5/modules/1/quiz/generate",
            headers=self.adm_hdr,
            json={
                "transcript": sample_transcript,
                "question_count": 6,
                "passing_score": 80,
                "force_regenerate": True,
                "fetch_captions": False,
            },
        )
        self.assertEqual(gen_res.status_code, 200, gen_res.text)
        gdata = gen_res.json()
        self.assertFalse(gdata["cached"])
        self.assertEqual(gdata["content_source"], "uploaded_transcript")
        self.assertEqual(gdata["passing_score"], 80)
        self.assertEqual(len(gdata["questions"]), 6)
        self.assertTrue(any(q.get("timestamp_label") == "00:30" for q in gdata["questions"]))

        # Re-generating with force_regenerate=False hits cache cleanly
        cached_res = self.client.post(
            "/api/admin/courses/5/modules/1/quiz/generate",
            headers=self.adm_hdr,
            json={
                "transcript": sample_transcript,
                "question_count": 6,
                "force_regenerate": False,
                "fetch_captions": False,
            },
        )
        self.assertEqual(cached_res.status_code, 200)
        self.assertTrue(cached_res.json()["cached"])

        # Admin manual fallback update & approval
        manual_qs = gdata["questions"][:5]
        manual_qs[0]["question"] = "Custom Edited: What handles automatic JSON validation in FastAPI?"
        upd_res = self.client.put(
            "/api/admin/courses/5/modules/1/quiz",
            headers=self.adm_hdr,
            json={
                "passing_score": 75,
                "status": "approved",
                "questions": manual_qs,
            },
        )
        self.assertEqual(upd_res.status_code, 200, upd_res.text)
        self.assertEqual(upd_res.json()["passing_score"], 75)
        self.assertEqual(upd_res.json()["content_source"], "manual_admin")


if __name__ == "__main__":
    unittest.main(verbosity=2)
