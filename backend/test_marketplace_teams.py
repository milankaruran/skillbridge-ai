"""Automated tests for Skill Swap Marketplace, credit awards, and AI Team Formation Lab."""
import os
import tempfile
import unittest

# Configure isolated SQLite database before importing app
_tmp_db = tempfile.NamedTemporaryFile(suffix=".db", delete=False)
_tmp_db.close()
os.environ["DATABASE_URL"] = f"sqlite:///{_tmp_db.name}"

from fastapi.testclient import TestClient  # noqa: E402
from app.main import app  # noqa: E402
from app.services.team_formation_service import evaluate_team_coverage  # noqa: E402


class SkillSwapAndTeamLabTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.client_ctx = TestClient(app)
        cls.client = cls.client_ctx.__enter__()

        # Register two fresh students for clean, deterministic credit & exchange assertions
        r1 = cls.client.post(
            "/api/auth/register",
            json={
                "full_name": "Python Mentor",
                "email": "py.mentor@test.edu",
                "password": "Password@123",
                "role": "student",
                "education": "B.Tech CS",
                "preferred_job_role": "Backend Developer",
            },
        )
        assert r1.status_code == 201, r1.text
        cls.stu1_token = r1.json()["access_token"]
        cls.stu1_hdr = {"Authorization": f"Bearer {cls.stu1_token}"}
        cls.stu1_id = r1.json()["user"]["id"]

        r2 = cls.client.post(
            "/api/auth/register",
            json={
                "full_name": "UI Designer",
                "email": "ui.designer@test.edu",
                "password": "Password@123",
                "role": "student",
                "education": "B.Des Interaction",
                "preferred_job_role": "UI/UX Designer",
            },
        )
        assert r2.status_code == 201, r2.text
        cls.stu2_token = r2.json()["access_token"]
        cls.stu2_hdr = {"Authorization": f"Bearer {cls.stu2_token}"}
        cls.stu2_id = r2.json()["user"]["id"]

        # Give student 2 UI skills and student 1 Python/SQL skills
        cls.client.put(
            "/api/auth/profile",
            headers=cls.stu1_hdr,
            json={"technical_skills": ["Python", "FastAPI", "SQL"], "availability": "Weekends"},
        )
        cls.client.put(
            "/api/auth/profile",
            headers=cls.stu2_hdr,
            json={"technical_skills": ["Figma", "UI Design", "CSS"], "availability": "Weekends"},
        )

        # Employer token to verify student-only RBAC
        emp = cls.client.post(
            "/api/auth/login",
            json={"email": "employer@skillbridge.ai", "password": "Employer@123"},
        )
        cls.emp_hdr = {"Authorization": f"Bearer {emp.json()['access_token']}"}

    @classmethod
    def tearDownClass(cls):
        cls.client_ctx.__exit__(None, None, None)
        try:
            os.remove(_tmp_db.name)
        except OSError:
            pass

    def test_01_skill_swap_listing_and_filters(self):
        # Employer cannot access student swap marketplace
        self.assertEqual(self.client.get("/api/swap/listings", headers=self.emp_hdr).status_code, 403)

        # Same teach & learn skill rejected
        bad = self.client.post(
            "/api/swap/listings",
            headers=self.stu1_hdr,
            json={
                "teach_skill": "Python",
                "teach_level": "Intermediate",
                "learn_skill": "python",
                "learn_level": "Beginner",
                "availability": "Weekends",
            },
        )
        self.assertEqual(bad.status_code, 400)

        # Create valid Python <-> UI Design listing by Student 1
        created = self.client.post(
            "/api/swap/listings",
            headers=self.stu1_hdr,
            json={
                "teach_skill": "Python",
                "teach_level": "Advanced",
                "learn_skill": "UI Design",
                "learn_level": "Beginner",
                "availability": "Weekends",
                "session_format": "Pair Coding",
                "description": "Python API lessons for UI design review",
            },
        )
        self.assertEqual(created.status_code, 201, created.text)
        listing = created.json()
        self.__class__.listing_id = listing["id"]

        # Filter by skill, level, and availability
        filtered = self.client.get(
            "/api/swap/listings?skill=Python&level=Advanced&availability=Weekends",
            headers=self.stu2_hdr,
        )
        self.assertEqual(filtered.status_code, 200)
        ids = [item["id"] for item in filtered.json()]
        self.assertIn(listing["id"], ids)

        # Unmatched availability returns empty for this listing
        miss = self.client.get(
            "/api/swap/listings?search=Python+API+lessons&availability=Mornings",
            headers=self.stu2_hdr,
        )
        self.assertEqual(miss.status_code, 200)
        self.assertNotIn(listing["id"], [x["id"] for x in miss.json()])

    def test_02_exchange_lifecycle_and_duplicate_credit_prevention(self):
        listing_id = self.__class__.listing_id

        # Cannot propose exchange to yourself
        self_prop = self.client.post(
            "/api/swap/exchanges",
            headers=self.stu1_hdr,
            json={"listing_id": listing_id, "offered_skill": "UI Design", "proposed_schedule": "Weekends"},
        )
        self.assertEqual(self_prop.status_code, 400)

        # Student 2 proposes UI Design <-> Python
        prop = self.client.post(
            "/api/swap/exchanges",
            headers=self.stu2_hdr,
            json={
                "listing_id": listing_id,
                "offered_skill": "UI Design",
                "proposed_schedule": "Weekends",
                "message": "I can teach UI design in exchange for Python!",
            },
        )
        self.assertEqual(prop.status_code, 201, prop.text)
        ex_id = prop.json()["id"]
        self.assertEqual(prop.json()["status"], "pending")

        # Duplicate active proposal rejected
        dup_prop = self.client.post(
            "/api/swap/exchanges",
            headers=self.stu2_hdr,
            json={"listing_id": listing_id, "offered_skill": "UI Design", "proposed_schedule": "Weekends"},
        )
        self.assertEqual(dup_prop.status_code, 400)

        # Proposer (stu2) cannot accept their own proposal
        wrong_accept = self.client.post(f"/api/swap/exchanges/{ex_id}/accept", headers=self.stu2_hdr)
        self.assertEqual(wrong_accept.status_code, 403)

        # Cannot confirm before acceptance
        early_confirm = self.client.post(f"/api/swap/exchanges/{ex_id}/confirm", headers=self.stu1_hdr)
        self.assertEqual(early_confirm.status_code, 400)

        # Recipient (stu1) accepts
        acc = self.client.post(f"/api/swap/exchanges/{ex_id}/accept", headers=self.stu1_hdr)
        self.assertEqual(acc.status_code, 200)
        self.assertEqual(acc.json()["status"], "accepted")

        # First confirmation (stu1): no credits yet
        c1 = self.client.post(f"/api/swap/exchanges/{ex_id}/confirm", headers=self.stu1_hdr)
        self.assertEqual(c1.status_code, 200)
        self.assertEqual(c1.json()["status"], "accepted")
        self.assertFalse(c1.json()["credits_awarded"])

        bal1_mid = self.client.get("/api/swap/credits", headers=self.stu1_hdr).json()["credit_balance"]
        bal2_mid = self.client.get("/api/swap/credits", headers=self.stu2_hdr).json()["credit_balance"]
        self.assertEqual(bal1_mid, 0)
        self.assertEqual(bal2_mid, 0)

        # Same user confirming twice before partner confirms is rejected
        c1_repeat = self.client.post(f"/api/swap/exchanges/{ex_id}/confirm", headers=self.stu1_hdr)
        self.assertEqual(c1_repeat.status_code, 400)

        # Second confirmation (stu2): completes exchange & awards 10 credits to BOTH
        c2 = self.client.post(f"/api/swap/exchanges/{ex_id}/confirm", headers=self.stu2_hdr)
        self.assertEqual(c2.status_code, 200)
        self.assertEqual(c2.json()["status"], "completed")
        self.assertTrue(c2.json()["credits_awarded"])

        cred1 = self.client.get("/api/swap/credits", headers=self.stu1_hdr).json()
        cred2 = self.client.get("/api/swap/credits", headers=self.stu2_hdr).json()
        self.assertEqual(cred1["credit_balance"], 10)
        self.assertEqual(cred2["credit_balance"], 10)
        self.assertEqual(len(cred1["transactions"]), 1)
        self.assertEqual(len(cred2["transactions"]), 1)

        # Duplicate confirmation after completion is blocked and credits stay at 10
        dup_c1 = self.client.post(f"/api/swap/exchanges/{ex_id}/confirm", headers=self.stu1_hdr)
        dup_c2 = self.client.post(f"/api/swap/exchanges/{ex_id}/confirm", headers=self.stu2_hdr)
        self.assertEqual(dup_c1.status_code, 400)
        self.assertEqual(dup_c2.status_code, 400)
        self.assertEqual(self.client.get("/api/swap/credits", headers=self.stu1_hdr).json()["credit_balance"], 10)
        self.assertEqual(self.client.get("/api/swap/credits", headers=self.stu2_hdr).json()["credit_balance"], 10)

    def test_03_decline_exchange_flow(self):
        # Student 2 creates listing, Student 1 proposes, Student 2 declines
        l2 = self.client.post(
            "/api/swap/listings",
            headers=self.stu2_hdr,
            json={
                "teach_skill": "Figma",
                "teach_level": "Intermediate",
                "learn_skill": "SQL",
                "learn_level": "Beginner",
                "availability": "Flexible",
            },
        ).json()
        prop = self.client.post(
            "/api/swap/exchanges",
            headers=self.stu1_hdr,
            json={"listing_id": l2["id"], "offered_skill": "SQL", "proposed_schedule": "Flexible"},
        ).json()
        dec = self.client.post(f"/api/swap/exchanges/{prop['id']}/decline", headers=self.stu2_hdr)
        self.assertEqual(dec.status_code, 200)
        self.assertEqual(dec.json()["status"], "declined")

    def test_04_team_coverage_calculation_and_matching(self):
        covered, missing, score = evaluate_team_coverage(
            ["Python", "React", "SQL", "Rust"],
            [["Python", "SQL"], ["React", "TypeScript"]],
        )
        self.assertEqual(covered, ["Python", "React", "SQL"])
        self.assertEqual(missing, ["Rust"])
        self.assertEqual(score, 75)

        # Recommend a team for a custom project including a missing niche skill ('Rust')
        rec1 = self.client.post(
            "/api/teams/recommend",
            headers=self.stu1_hdr,
            json={
                "project_title": "AI Campus Assistant",
                "description": "Full-stack AI web app with Rust microservice",
                "required_skills": ["Python", "React", "SQL", "Machine Learning", "Rust"],
                "schedule": "Weekends",
                "team_size": 4,
                "learning_goal": "Full-Stack AI Engineering",
                "variation_seed": 0,
            },
        )
        self.assertEqual(rec1.status_code, 200, rec1.text)
        data1 = rec1.json()
        self.assertEqual(len(data1["members"]), 4)
        self.assertIn("Rust", data1["missing_skills"])
        self.assertIn("Python", data1["covered_skills"])
        self.assertIn("React", data1["covered_skills"])
        self.assertGreaterEqual(data1["coverage_score"], 60)
        self.assertIn(data1["matching_mode"], ("transparent_algorithm", "external_ai"))
        for m in data1["members"]:
            self.assertTrue(m["assigned_role"])
            self.assertTrue(m["explanation"])

        # Regenerate with variation_seed=1
        rec2 = self.client.post(
            "/api/teams/recommend",
            headers=self.stu1_hdr,
            json={
                "project_title": "AI Campus Assistant",
                "required_skills": ["Python", "React", "SQL", "Machine Learning", "Rust"],
                "schedule": "Weekends",
                "team_size": 4,
                "learning_goal": "Full-Stack AI Engineering",
                "variation_seed": 1,
            },
        )
        self.assertEqual(rec2.status_code, 200)

        # Save team and verify persistence + update + auth
        save_res = self.client.post(
            "/api/teams",
            headers=self.stu1_hdr,
            json={
                "project_title": "AI Campus Assistant",
                "team_name": "Alpha Builders",
                "description": "Team unit test",
                "required_skills": ["Python", "React", "SQL", "Rust"],
                "schedule": "Weekends",
                "learning_goal": "Full-Stack AI Engineering",
                "matching_mode": data1["matching_mode"],
                "ai_summary": data1["ai_summary"],
                "members": [
                    {
                        "user_id": m["user_id"],
                        "assigned_role": m["assigned_role"],
                        "matched_skills": m["matched_skills"],
                        "complementary_skills": m["complementary_skills"],
                        "compatibility_score": m["compatibility_score"],
                        "explanation": m["explanation"],
                    }
                    for m in data1["members"][:2]
                ],
            },
        )
        self.assertEqual(save_res.status_code, 201, save_res.text)
        team_id = save_res.json()["id"]

        # Student 2 cannot edit Student 1's saved team
        forbidden_edit = self.client.put(
            f"/api/teams/{team_id}",
            headers=self.stu2_hdr,
            json={"team_name": "Hijacked"},
        )
        self.assertEqual(forbidden_edit.status_code, 403)

        # Student 1 adjusts members (keeps only stu1 + stu2) -> coverage recalculated server-side
        upd = self.client.put(
            f"/api/teams/{team_id}",
            headers=self.stu1_hdr,
            json={
                "team_name": "Alpha Builders v2",
                "members": [
                    {"user_id": self.stu1_id, "assigned_role": "Backend Lead", "matched_skills": ["Python", "SQL"], "complementary_skills": ["Python", "SQL"], "compatibility_score": 88, "explanation": "Backend"},
                    {"user_id": self.stu2_id, "assigned_role": "UI Lead", "matched_skills": [], "complementary_skills": [], "compatibility_score": 76, "explanation": "Design"},
                ],
            },
        )
        self.assertEqual(upd.status_code, 200, upd.text)
        self.assertEqual(upd.json()["team_name"], "Alpha Builders v2")
        self.assertEqual(upd.json()["coverage_score"], 50)  # Python & SQL out of 4
        self.assertIn("React", upd.json()["missing_skills"])
        self.assertIn("Rust", upd.json()["missing_skills"])

        # Delete team
        self.assertEqual(self.client.delete(f"/api/teams/{team_id}", headers=self.stu1_hdr).status_code, 200)


if __name__ == "__main__":
    unittest.main(verbosity=2)
