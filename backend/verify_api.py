"""End-to-end API verification for SkillBridge AI."""
from fastapi.testclient import TestClient
from app.main import app


def run_checks():
    with TestClient(app) as client:
        # 1. Health
        r = client.get("/api/public/health")
        assert r.status_code == 200, r.text

        # 2. Public endpoints
        assert len(client.get("/api/public/courses").json()) >= 10
        assert len(client.get("/api/public/jobs").json()) >= 15
        cs = client.get("/api/public/career-success").json()
        assert cs["totals"]["students_enrolled"] >= 10

        # 3. Demo Logins
        stu_login = client.post("/api/auth/login", json={"email": "student@skillbridge.ai", "password": "Student@123"})
        assert stu_login.status_code == 200, stu_login.text
        stu_token = stu_login.json()["access_token"]
        stu_hdr = {"Authorization": f"Bearer {stu_token}"}

        emp_login = client.post("/api/auth/login", json={"email": "employer@skillbridge.ai", "password": "Employer@123"})
        assert emp_login.status_code == 200, emp_login.text
        emp_hdr = {"Authorization": f"Bearer {emp_login.json()['access_token']}"}

        adm_login = client.post("/api/auth/login", json={"email": "admin@skillbridge.ai", "password": "Admin@123"})
        assert adm_login.status_code == 200, adm_login.text
        adm_hdr = {"Authorization": f"Bearer {adm_login.json()['access_token']}"}

        # 4. RBAC Enforcement
        assert client.get("/api/admin/overview", headers=stu_hdr).status_code == 403
        assert client.get("/api/employer/dashboard", headers=stu_hdr).status_code == 403
        assert client.get("/api/student/dashboard", headers=emp_hdr).status_code == 403

        # 5. Student Dashboard
        dash = client.get("/api/student/dashboard", headers=stu_hdr)
        assert dash.status_code == 200, dash.text
        assert dash.json()["profile_completion"] > 0

        # 6. Skill Assessment Flow
        start = client.post(
            "/api/student/assessment/start",
            headers=stu_hdr,
            json={
                "name": "Aarav Sharma",
                "education": "B.Tech Computer Science",
                "department": "CSE",
                "current_year": "3rd Year",
                "technical_skills": ["Python", "HTML", "CSS", "JavaScript", "SQL"],
                "career_interests": ["Full-Stack Development"],
                "experience_level": "Beginner",
                "preferred_job_role": "Junior Web Developer",
            },
        )
        assert start.status_code == 200, start.text
        assess_id = start.json()["assessment_id"]
        qs = start.json()["questions"]
        assert len(qs) >= 12
        sub_res = client.post(
            "/api/student/assessment/submit",
            headers=stu_hdr,
            json={
                "assessment_id": assess_id,
                "answers": [{"question_id": q["id"], "selected_option": 0} for q in qs],
            },
        )
        assert sub_res.status_code == 200, sub_res.text
        assert "overall_score" in sub_res.json()

        # 7. Projects Flow + File Upload
        projs = client.get("/api/student/projects", headers=stu_hdr).json()
        assert len(projs) >= 12
        pid = projs[2]["id"]
        assert client.post(f"/api/student/projects/{pid}/start", headers=stu_hdr).status_code == 200
        up = client.post(
            f"/api/student/projects/{pid}/upload",
            headers=stu_hdr,
            files={"file": ("readme.md", b"# Calculator Demo", "text/markdown")},
        )
        assert up.status_code == 200, up.text
        prog = client.put(
            f"/api/student/projects/{pid}/progress",
            headers=stu_hdr,
            json={"completed_steps": [0, 1, 2, 3], "repo_url": "https://github.com/demo/calc", "notes": "Done", "submit": True},
        )
        assert prog.status_code == 200 and prog.json()["progress_percent"] == 100

        # 8. Smart Job Matching & Application
        jobs = client.get("/api/student/jobs", headers=stu_hdr).json()
        assert len(jobs) >= 15
        assert "breakdown" in jobs[0]
        target_job_id = jobs[0]["id"]
        app_res = client.post(
            f"/api/student/jobs/{target_job_id}/apply",
            headers=stu_hdr,
            json={"action": "applied", "cover_note": "Testing demo application flow"},
        )
        assert app_res.status_code == 200, app_res.text

        # 9. AI Resume Builder
        resumes = client.get("/api/student/resumes", headers=stu_hdr).json()
        assert len(resumes) >= 1
        r0 = resumes[0]
        saved_res = client.post("/api/student/resumes", headers=stu_hdr, json={**r0, "ai_summary": None})
        assert saved_res.status_code == 200 and saved_res.json()["quality_score"] > 0

        # 10. Interview Prep
        iqs = client.get("/api/student/interview/questions?category=Python", headers=stu_hdr).json()
        assert len(iqs) >= 3
        isub = client.post(
            "/api/student/interview/submit",
            headers=stu_hdr,
            json={"category": "Python", "mode": "mock", "answers": [{"question_id": q["id"], "selected_option": 0} for q in iqs]},
        )
        assert isub.status_code == 200 and "score" in isub.json()

        # 11. Learning Hub
        courses = client.get("/api/student/courses", headers=stu_hdr).json()
        cid = courses[2]["id"]
        assert client.post(f"/api/student/courses/{cid}/enroll", headers=stu_hdr).status_code == 200
        assert client.post(f"/api/student/courses/{cid}/lesson/1/complete?quiz_score=100", headers=stu_hdr).status_code == 200

        # 12. Employer Flow
        assert client.get("/api/employer/dashboard", headers=emp_hdr).status_code == 200
        assert len(client.get("/api/employer/candidates?skill=Python", headers=emp_hdr).json()) >= 1
        emp_apps = client.get("/api/employer/applications", headers=emp_hdr).json()
        if emp_apps:
            upd = client.patch(
                f"/api/employer/applications/{emp_apps[0]['id']}/status",
                headers=emp_hdr,
                json={"status": "shortlisted"},
            )
            assert upd.status_code == 200

        # 13. Support & Admin Flow
        ai_help = client.post("/api/public/support/assistant", json={"query": "How do job match scores work?"})
        assert ai_help.status_code == 200 and "50%" in ai_help.json()["reply"]
        t_create = client.post(
            "/api/public/support/tickets",
            headers=stu_hdr,
            json={"category": "Technical Issues", "subject": "Verify ticket", "description": "Testing support flow", "priority": "normal"},
        )
        assert t_create.status_code == 200
        tid = t_create.json()["id"]

        adm_ov = client.get("/api/admin/overview", headers=adm_hdr)
        assert adm_ov.status_code == 200
        t_upd = client.patch(
            f"/api/admin/tickets/{tid}",
            headers=adm_hdr,
            json={"status": "resolved", "admin_reply": "Verified working!"},
        )
        assert t_upd.status_code == 200 and t_upd.json()["status"] == "resolved"

        # 14. Register fresh student
        reg = client.post(
            "/api/auth/register",
            json={
                "full_name": "Test Live User",
                "email": "live.verify@example.com",
                "password": "Password@123",
                "role": "student",
            },
        )
        # Clean up if rerun or assert 201/400
        assert reg.status_code in (201, 400)

        print("ALL END-TO-END API CHECKS PASSED SUCCESSFULLY!")


if __name__ == "__main__":
    run_checks()
