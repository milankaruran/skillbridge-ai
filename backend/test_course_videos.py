"""Automated tests for Course Video Player APIs, URL validation, progress tracking, and Admin editing."""
import os
import tempfile
import unittest

_tmp_db = tempfile.NamedTemporaryFile(suffix=".db", delete=False)
_tmp_db.close()
os.environ["DATABASE_URL"] = f"sqlite:///{_tmp_db.name}"

from fastapi.testclient import TestClient  # noqa: E402
from app.main import app  # noqa: E402
from app.services.video_service import validate_video_url  # noqa: E402


class CourseVideoTests(unittest.TestCase):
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

    def test_01_video_url_validation(self):
        self.assertEqual(validate_video_url("https://www.youtube.com/watch?v=kqtD5dpn9C8")[0], True)
        self.assertEqual(validate_video_url("https://youtu.be/kqtD5dpn9C8")[:2], (True, "youtube"))
        self.assertEqual(validate_video_url("https://cdn.example.com/lessons/intro.mp4")[:2], (True, "mp4"))
        self.assertEqual(validate_video_url("")[:2], (True, "none"))
        self.assertFalse(validate_video_url("javascript:alert(1)")[0])
        self.assertFalse(validate_video_url("https://example.com/not-a-video")[0])

    def test_02_all_seeded_courses_and_modules_have_valid_videos(self):
        res = self.client.get("/api/student/courses", headers=self.stu_hdr)
        self.assertEqual(res.status_code, 200)
        courses = res.json()
        self.assertGreaterEqual(len(courses), 10)
        for c in courses:
            ok, vtype, _ = validate_video_url(c.get("video_url"))
            self.assertTrue(ok and vtype in ("youtube", "mp4"), f"Missing/invalid course video for {c['title']}")
            self.assertGreaterEqual(len(c["modules"]), 3)
            for mod in c["modules"]:
                mok, mvtype, _ = validate_video_url(mod.get("video_url"))
                self.assertTrue(mok and mvtype in ("youtube", "mp4"), f"Missing/invalid module video for {c['title']} M{mod['id']}")

    def test_03_video_progress_persistence_and_quiz_certificate_preserved(self):
        courses = self.client.get("/api/student/courses", headers=self.stu_hdr).json()
        target = courses[2]  # HTML, CSS & Responsive Web Design
        cid = target["id"]

        # Enroll and track video progress for modules 1 and 2
        self.assertEqual(self.client.post(f"/api/student/courses/{cid}/enroll", headers=self.stu_hdr).status_code, 200)

        p1 = self.client.post(
            f"/api/student/courses/{cid}/lesson/1/video-progress",
            headers=self.stu_hdr,
            json={"watched_seconds": 120.5, "duration_seconds": 300.0},
        )
        self.assertEqual(p1.status_code, 200, p1.text)
        self.assertEqual(p1.json()["entry"]["percent"], 40)
        self.assertFalse(p1.json()["entry"]["completed"])

        # Watch module 2 to 95% -> marks video completed
        p2 = self.client.post(
            f"/api/student/courses/{cid}/lesson/2/video-progress",
            headers=self.stu_hdr,
            json={"watched_seconds": 285.0, "duration_seconds": 300.0},
        )
        self.assertEqual(p2.status_code, 200)
        self.assertEqual(p2.json()["entry"]["percent"], 95)
        self.assertTrue(p2.json()["entry"]["completed"])

        # Re-fetch courses and confirm resume state persisted
        refetched = next(c for c in self.client.get("/api/student/courses", headers=self.stu_hdr).json() if c["id"] == cid)
        self.assertEqual(refetched["enrollment"]["video_progress"]["1"]["watched_seconds"], 120.5)
        self.assertEqual(refetched["enrollment"]["video_progress"]["2"]["percent"], 95)

        # Complete all 3 module quizzes and verify certificate generation still works
        for mid in (1, 2, 3):
            comp = self.client.post(
                f"/api/student/courses/{cid}/lesson/{mid}/complete?quiz_score=100",
                headers=self.stu_hdr,
            )
            self.assertEqual(comp.status_code, 200)
        final_data = comp.json()
        self.assertTrue(final_data["completed"])
        self.assertTrue(final_data["certificate_code"])
        self.assertEqual(final_data["video_progress"]["1"]["watched_seconds"], 120.5)

    def test_04_admin_course_video_editing_and_rbac(self):
        # Student forbidden from admin video endpoints
        self.assertEqual(self.client.get("/api/admin/courses", headers=self.stu_hdr).status_code, 403)

        courses = self.client.get("/api/admin/courses", headers=self.adm_hdr).json()
        cid = courses[0]["id"]

        # Reject invalid URL
        bad = self.client.put(
            f"/api/admin/courses/{cid}/videos",
            headers=self.adm_hdr,
            json={"video_url": "https://example.com/bad-link", "modules": []},
        )
        self.assertEqual(bad.status_code, 400)

        # Update Module 1 to an MP4 URL and Module 2 to cleared (unavailable)
        mp4_url = "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4"
        upd = self.client.put(
            f"/api/admin/courses/{cid}/videos",
            headers=self.adm_hdr,
            json={
                "video_url": mp4_url,
                "modules": [
                    {"module_id": 1, "video_url": mp4_url, "video_title": "MP4 Lesson 1"},
                    {"module_id": 2, "video_url": "", "video_title": "Unavailable Lesson"},
                ],
            },
        )
        self.assertEqual(upd.status_code, 200, upd.text)
        mods = {m["id"]: m for m in upd.json()["modules"]}
        self.assertEqual(mods[1]["video_url"], mp4_url)
        self.assertEqual(mods[2]["video_url"], "")


if __name__ == "__main__":
    unittest.main(verbosity=2)
