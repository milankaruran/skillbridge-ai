from datetime import datetime, timedelta, timezone
from sqlalchemy.orm import Session

from .models import (
    AssessmentQuestion,
    AssessmentResult,
    Course,
    CreditTransaction,
    EmployerProfile,
    Enrollment,
    InterviewQuestion,
    InterviewSession,
    Job,
    JobApplication,
    ModuleQuiz,
    Notification,
    Project,
    ProjectSubmission,
    ProjectTeam,
    ProjectTeamMember,
    Resume,
    SkillAssessment,
    SkillExchange,
    SkillSwapListing,
    StudentProfile,
    SupportTicket,
    User,
)
from .services.course_curriculum_data import COURSE_CURRICULUM_DATA
from .services.quiz_service import compute_quiz_source_hash, validate_quiz_questions
from .security import hash_password


def seed_database(db: Session) -> None:
    """Seed realistic demonstration records if the database is empty."""
    if db.query(User).count() > 0:
        return

    now = datetime.now(timezone.utc)

    # 1. Admin Account
    admin_user = User(
        email="admin@skillbridge.ai",
        password_hash=hash_password("Admin@123"),
        full_name="Dr. Meera Krishnan",
        role="admin",
        is_demo=True,
    )
    db.add(admin_user)

    # 2. 10 Demo Students (first one is the primary student demo account)
    students_seed = [
        {
            "email": "student@skillbridge.ai",
            "name": "Aarav Sharma",
            "education": "B.Tech Computer Science",
            "department": "Computer Science & Engineering",
            "year": "3rd Year",
            "skills": ["Python", "HTML", "CSS", "JavaScript", "SQL", "Git"],
            "interests": ["Full-Stack Development", "AI Engineering", "Cloud"],
            "exp": "Beginner",
            "role": "Junior Full-Stack Developer",
            "loc": "Bengaluru / Remote",
            "bio": "CS undergraduate passionate about building practical AI-assisted web applications.",
            "completion": 82,
            "level": "Intermediate",
            "readiness": 74,
        },
        {
            "email": "priya.nair@demo.skillbridge.ai",
            "name": "Priya Nair",
            "education": "B.Tech Information Technology",
            "department": "Information Technology",
            "year": "Final Year",
            "skills": ["Python", "React", "TypeScript", "FastAPI", "PostgreSQL", "Docker"],
            "interests": ["Full-Stack Development", "Backend Systems"],
            "exp": "Intermediate",
            "role": "Full-Stack Software Engineer",
            "loc": "Hyderabad / Remote",
            "bio": "Final-year IT student with 2 internships and full-stack TypeScript projects.",
            "completion": 92,
            "level": "Job-Ready",
            "readiness": 88,
        },
        {
            "email": "rohan.verma@demo.skillbridge.ai",
            "name": "Rohan Verma",
            "education": "BCA",
            "department": "Computer Applications",
            "year": "3rd Year",
            "skills": ["Java", "SQL", "Spring Boot", "HTML", "CSS"],
            "interests": ["Backend Engineering", "Enterprise Java"],
            "exp": "Beginner",
            "role": "Junior Java Developer",
            "loc": "Pune",
            "bio": "Focused on Java backend systems, relational databases, and REST APIs.",
            "completion": 75,
            "level": "Developing",
            "readiness": 68,
        },
        {
            "email": "ananya.iyer@demo.skillbridge.ai",
            "name": "Ananya Iyer",
            "education": "B.Tech AI & Data Science",
            "department": "Artificial Intelligence",
            "year": "Final Year",
            "skills": ["Python", "Pandas", "Scikit-Learn", "SQL", "Data Visualization", "FastAPI"],
            "interests": ["Data Science", "Machine Learning", "MLOps"],
            "exp": "Intermediate",
            "role": "Junior ML Engineer",
            "loc": "Bengaluru",
            "bio": "Building predictive models and clean data pipelines for real-world datasets.",
            "completion": 90,
            "level": "Job-Ready",
            "readiness": 86,
        },
        {
            "email": "kabir.mehta@demo.skillbridge.ai",
            "name": "Kabir Mehta",
            "education": "B.E. Electronics & CS",
            "department": "Electronics & Computer Science",
            "year": "2nd Year",
            "skills": ["C++", "Python", "Data Structures", "Algorithms"],
            "interests": ["Competitive Programming", "Backend"],
            "exp": "Beginner",
            "role": "Software Engineering Intern",
            "loc": "Remote",
            "bio": "Strong DSA fundamentals; actively building first web and database projects.",
            "completion": 64,
            "level": "Developing",
            "readiness": 59,
        },
        {
            "email": "sneha.patel@demo.skillbridge.ai",
            "name": "Sneha Patel",
            "education": "MCA",
            "department": "Master of Computer Applications",
            "year": "2nd Year",
            "skills": ["React", "JavaScript", "Tailwind CSS", "Node.js", "MongoDB", "Figma"],
            "interests": ["Frontend Engineering", "UI/UX"],
            "exp": "Intermediate",
            "role": "Frontend Developer",
            "loc": "Ahmedabad / Remote",
            "bio": "Design-minded frontend engineer crafting accessible, responsive interfaces.",
            "completion": 88,
            "level": "Job-Ready",
            "readiness": 83,
        },
        {
            "email": "vikram.rao@demo.skillbridge.ai",
            "name": "Vikram Rao",
            "education": "B.Tech Computer Science",
            "department": "Computer Science",
            "year": "Final Year",
            "skills": ["Python", "SQL", "Power BI", "Excel", "Statistics"],
            "interests": ["Data Analytics", "Business Intelligence"],
            "exp": "Beginner",
            "role": "Data Analyst",
            "loc": "Chennai",
            "bio": "Translating operational metrics into clear, actionable dashboards.",
            "completion": 78,
            "level": "Intermediate",
            "readiness": 73,
        },
        {
            "email": "divya.menon@demo.skillbridge.ai",
            "name": "Divya Menon",
            "education": "B.Sc Computer Science",
            "department": "Computer Science",
            "year": "3rd Year",
            "skills": ["HTML", "CSS", "JavaScript", "Communication", "Testing"],
            "interests": ["QA Engineering", "Product Support"],
            "exp": "Beginner",
            "role": "QA & Automation Intern",
            "loc": "Kochi / Remote",
            "bio": "Detail-oriented tester learning automated web testing and API validation.",
            "completion": 70,
            "level": "Developing",
            "readiness": 65,
        },
        {
            "email": "arjun.das@demo.skillbridge.ai",
            "name": "Arjun Das",
            "education": "B.Tech Computer Science",
            "department": "Computer Science",
            "year": "Final Year",
            "skills": ["Python", "React", "AWS", "Docker", "Linux", "SQL"],
            "interests": ["Cloud & DevOps", "Platform Engineering"],
            "exp": "Intermediate",
            "role": "Cloud & DevOps Associate",
            "loc": "Bengaluru",
            "bio": "Automating CI/CD workflows and containerized deployments.",
            "completion": 86,
            "level": "Job-Ready",
            "readiness": 82,
        },
        {
            "email": "zoya.khan@demo.skillbridge.ai",
            "name": "Zoya Khan",
            "education": "B.Tech Data Science",
            "department": "Data Science",
            "year": "2nd Year",
            "skills": ["Python", "NumPy", "Git", "Communication"],
            "interests": ["AI Research", "NLP"],
            "exp": "Beginner",
            "role": "AI/ML Intern",
            "loc": "Delhi NCR / Remote",
            "bio": "Exploring natural language processing and applied machine learning.",
            "completion": 60,
            "level": "Developing",
            "readiness": 56,
        },
    ]

    student_users = []
    for idx, s in enumerate(students_seed):
        u = User(
            email=s["email"],
            password_hash=hash_password("Student@123"),
            full_name=s["name"],
            role="student",
            is_demo=True,
        )
        db.add(u)
        db.flush()
        sp = StudentProfile(
            user_id=u.id,
            education=s["education"],
            department=s["department"],
            current_year=s["year"],
            technical_skills=s["skills"],
            career_interests=s["interests"],
            experience_level=s["exp"],
            preferred_job_role=s["role"],
            preferred_location=s["loc"],
            bio=s["bio"],
            github_url=f"https://github.com/demo-{s['name'].lower().replace(' ', '-')}",
            linkedin_url=f"https://linkedin.com/in/demo-{s['name'].lower().replace(' ', '-')}",
            profile_completion=s["completion"],
            skill_level=s["level"],
            career_readiness_score=s["readiness"],
            is_demo=True,
        )
        db.add(sp)
        student_users.append(u)

    # 3. 5 Demo Employers
    employers_seed = [
        {
            "email": "employer@skillbridge.ai",
            "name": "Vikramaditya Sen",
            "company": "NovaStack Labs (Demo)",
            "industry": "AI & Cloud SaaS",
            "size": "120-250 employees",
            "location": "Bengaluru / Remote",
            "website": "https://novastack-demo.example.com",
            "desc": "Demo partner company building developer productivity tools and applied AI assistants.",
            "color": "#0D9488",
        },
        {
            "email": "talent@finpulse.demo.ai",
            "name": "Neha Kulkarni",
            "company": "FinPulse Analytics (Demo)",
            "industry": "FinTech & Data",
            "size": "50-120 employees",
            "location": "Mumbai / Hybrid",
            "website": "https://finpulse-demo.example.com",
            "desc": "Demo financial analytics startup hiring early-career Python, SQL, and React engineers.",
            "color": "#101828",
        },
        {
            "email": "hiring@cloudloom.demo.ai",
            "name": "Siddharth Roy",
            "company": "CloudLoom Systems (Demo)",
            "industry": "Cloud Infrastructure",
            "size": "200-500 employees",
            "location": "Hyderabad",
            "website": "https://cloudloom-demo.example.com",
            "desc": "Demo cloud automation firm offering mentored internships and associate engineering roles.",
            "color": "#0284C7",
        },
        {
            "email": "careers@vervehealth.demo.ai",
            "name": "Dr. Kavita Bose",
            "company": "VerveHealth Tech (Demo)",
            "industry": "HealthTech",
            "size": "50-100 employees",
            "location": "Pune / Remote",
            "website": "https://vervehealth-demo.example.com",
            "desc": "Demo digital healthcare platform focused on accessible patient triage software.",
            "color": "#059669",
        },
        {
            "email": "jobs@pixelcraft.demo.ai",
            "name": "Rhea Kapoor",
            "company": "PixelCraft Digital (Demo)",
            "industry": "Web & Product Studio",
            "size": "25-50 employees",
            "location": "Remote",
            "website": "https://pixelcraft-demo.example.com",
            "desc": "Demo product studio crafting modern web applications with React and TypeScript.",
            "color": "#7C3AED",
        },
    ]

    employer_profiles = []
    for emp in employers_seed:
        eu = User(
            email=emp["email"],
            password_hash=hash_password("Employer@123"),
            full_name=emp["name"],
            role="employer",
            is_demo=True,
        )
        db.add(eu)
        db.flush()
        ep = EmployerProfile(
            user_id=eu.id,
            company_name=emp["company"],
            industry=emp["industry"],
            company_size=emp["size"],
            location=emp["location"],
            website=emp["website"],
            description=emp["desc"],
            logo_color=emp["color"],
            verified=True,
            is_demo=True,
        )
        db.add(ep)
        db.flush()
        employer_profiles.append(ep)

    # 4. 10 Courses (Free + Affordable)
    courses_seed = [
        {
            "title": "Python Programming Foundations",
            "category": "Programming",
            "level": "Beginner",
            "instructor": "Prof. Anirudh Rao",
            "duration": "8 hours",
            "price": 0.0,
            "is_free": True,
            "skills": ["Python", "Data Structures", "Problem Solving"],
            "desc": "Master Python syntax, functions, collections, file handling, and clean problem-solving patterns.",
            "enrolled": 420,
        },
        {
            "title": "Modern React & TypeScript Bootcamp",
            "category": "Web Development",
            "level": "Intermediate",
            "instructor": "Kavya Menon",
            "duration": "12 hours",
            "price": 399.0,
            "is_free": False,
            "skills": ["React", "TypeScript", "API Integration", "Tailwind CSS"],
            "desc": "Build production-grade component architectures, hooks, state management, and REST API integrations.",
            "enrolled": 315,
        },
        {
            "title": "HTML, CSS & Responsive Web Design",
            "category": "Web Development",
            "level": "Beginner",
            "instructor": "Rohan Kulkarni",
            "duration": "6 hours",
            "price": 0.0,
            "is_free": True,
            "skills": ["HTML", "CSS", "JavaScript", "Responsive Design"],
            "desc": "Create accessible, mobile-first layouts using semantic HTML, Flexbox, Grid, and modern CSS.",
            "enrolled": 510,
        },
        {
            "title": "SQL & Relational Database Engineering",
            "category": "Database Management",
            "level": "Beginner",
            "instructor": "Dr. Meera Krishnan",
            "duration": "7 hours",
            "price": 0.0,
            "is_free": True,
            "skills": ["SQL", "Database Design", "Joins", "Indexing"],
            "desc": "Design normalized schemas, write analytical queries, joins, aggregations, and optimize indexes.",
            "enrolled": 380,
        },
        {
            "title": "FastAPI & Scalable REST APIs",
            "category": "Programming",
            "level": "Intermediate",
            "instructor": "Siddharth Nair",
            "duration": "9 hours",
            "price": 499.0,
            "is_free": False,
            "skills": ["FastAPI", "Python", "REST APIs", "SQLAlchemy"],
            "desc": "Architect secure Python backends with Pydantic validation, JWT auth, and SQLAlchemy ORM.",
            "enrolled": 240,
        },
        {
            "title": "Applied Artificial Intelligence & Prompt Systems",
            "category": "Artificial Intelligence",
            "level": "Intermediate",
            "instructor": "Dr. Vivek Sharma",
            "duration": "10 hours",
            "price": 599.0,
            "is_free": False,
            "skills": ["Python", "AI Engineering", "LLM APIs", "Evaluation"],
            "desc": "Integrate LLM workflows, structured outputs, fallback engines, and ethical AI guardrails into apps.",
            "enrolled": 295,
        },
        {
            "title": "Data Science with Pandas & Scikit-Learn",
            "category": "Data Science",
            "level": "Intermediate",
            "instructor": "Anjali Deshmukh",
            "duration": "14 hours",
            "price": 499.0,
            "is_free": False,
            "skills": ["Pandas", "Scikit-Learn", "Data Visualization", "Statistics"],
            "desc": "Clean messy datasets, engineer features, and train supervised ML models with clear evaluation.",
            "enrolled": 265,
        },
        {
            "title": "Git, GitHub & Collaborative Engineering",
            "category": "Programming",
            "level": "Beginner",
            "instructor": "Arjun Nair",
            "duration": "4 hours",
            "price": 0.0,
            "is_free": True,
            "skills": ["Git", "GitHub", "CI/CD"],
            "desc": "Master branching, pull requests, code reviews, and conflict resolution for team projects.",
            "enrolled": 480,
        },
        {
            "title": "Technical Communication & Interview Storytelling",
            "category": "Communication Skills",
            "level": "Beginner",
            "instructor": "Nandini Bose",
            "duration": "5 hours",
            "price": 0.0,
            "is_free": True,
            "skills": ["Communication", "STAR Method", "Presentation"],
            "desc": "Articulate system decisions clearly, structure behavioral answers, and write crisp project docs.",
            "enrolled": 340,
        },
        {
            "title": "Machine Learning Systems & Deployment",
            "category": "Artificial Intelligence",
            "level": "Advanced",
            "instructor": "Dr. Vivek Sharma",
            "duration": "16 hours",
            "price": 799.0,
            "is_free": False,
            "skills": ["Machine Learning", "FastAPI", "Docker", "MLOps"],
            "desc": "Package trained models behind fast APIs, monitor drift, and deploy reliable inference pipelines.",
            "enrolled": 175,
        },
    ]

    # 4. 10 Courses (Free + Affordable) with verified embeddable YouTube video lessons per module
    course_video_map = {
        "Python Programming Foundations": [
            ("https://www.youtube.com/watch?v=kqtD5dpn9C8", "Python Foundations in 1 Hour (Programming with Mosh)"),
            ("https://www.youtube.com/watch?v=Ej_02ICOIgs", "Object-Oriented Programming with Python (freeCodeCamp)"),
            ("https://www.youtube.com/watch?v=rfscVS0vtbw", "Full Python Concepts & Capstone Walkthrough (freeCodeCamp)"),
        ],
        "Modern React & TypeScript Bootcamp": [
            ("https://www.youtube.com/watch?v=bMknfKXIFA8", "React Components, State & Hooks (freeCodeCamp)"),
            ("https://www.youtube.com/watch?v=30LWjhZzg50", "TypeScript Fundamentals & Typing Props (freeCodeCamp)"),
            ("https://www.youtube.com/watch?v=ft30zcMlFao", "Modern UI Styling with Tailwind CSS (freeCodeCamp)"),
        ],
        "HTML, CSS & Responsive Web Design": [
            ("https://www.youtube.com/watch?v=mU6anWqZJcc", "HTML5 & CSS3 From Scratch (freeCodeCamp)"),
            ("https://www.youtube.com/watch?v=srvUrASNj0s", "Responsive Web Design & Media Queries (freeCodeCamp)"),
            ("https://www.youtube.com/watch?v=PkZNo7MFNFg", "Interactive Web Pages with JavaScript (freeCodeCamp)"),
        ],
        "SQL & Relational Database Engineering": [
            ("https://www.youtube.com/watch?v=7S_tz1z_5bA", "SQL Queries, Filtering & Joins (Programming with Mosh)"),
            ("https://www.youtube.com/watch?v=ztHopE5Wnpc", "Relational Database Design & Normalization (freeCodeCamp)"),
            ("https://www.youtube.com/watch?v=qw--VYLpxG4", "PostgreSQL & Indexing Deep Dive (freeCodeCamp)"),
        ],
        "FastAPI & Scalable REST APIs": [
            ("https://www.youtube.com/watch?v=-MTSQjw5DrM", "RESTful API Principles in 100 Seconds (Fireship)"),
            ("https://www.youtube.com/watch?v=0sOvCWFmrtA", "Python API Development with FastAPI (freeCodeCamp)"),
            ("https://www.youtube.com/watch?v=HXV3zeQKqGY", "Database Persistence & SQL Integration (freeCodeCamp)"),
        ],
        "Applied Artificial Intelligence & Prompt Systems": [
            ("https://www.youtube.com/watch?v=_ZvnD73m40o", "Prompt Engineering & LLM Best Practices (freeCodeCamp)"),
            ("https://www.youtube.com/watch?v=lG7Uxts9SXs", "Building LLM Workflows with LangChain (freeCodeCamp)"),
            ("https://www.youtube.com/watch?v=7eh4d6sabA0", "Evaluating AI & ML Systems (Programming with Mosh)"),
        ],
        "Data Science with Pandas & Scikit-Learn": [
            ("https://www.youtube.com/watch?v=vmEHCJofslg", "Pandas DataFrames, Filtering & GroupBy (Keith Galli)"),
            ("https://www.youtube.com/watch?v=r-uOLxNrNk8", "Data Analysis with NumPy & Pandas (freeCodeCamp)"),
            ("https://www.youtube.com/watch?v=pqNCD_5r0IU", "Machine Learning with Scikit-Learn (freeCodeCamp)"),
        ],
        "Git, GitHub & Collaborative Engineering": [
            ("https://www.youtube.com/watch?v=RGOj5yH7evk", "Git & GitHub Core Workflow (freeCodeCamp)"),
            ("https://www.youtube.com/watch?v=R8_veQiYBjI", "CI/CD Pipelines with GitHub Actions (TechWorld with Nana)"),
            ("https://www.youtube.com/watch?v=8hly31xKli0", "Clean Problem Solving & Code Reviews (freeCodeCamp)"),
        ],
        "Technical Communication & Interview Storytelling": [
            ("https://www.youtube.com/watch?v=HAnw168huqA", "Think Fast, Talk Smart: Communication (Stanford GSB)"),
            ("https://www.youtube.com/watch?v=PuZw3PEECIU", "Mastering the STAR Interview Method (Indeed)"),
            ("https://www.youtube.com/watch?v=dRqN4BuhCHU", "Behavioral Answers for Technical Roles (Interview Query)"),
        ],
        "Machine Learning Systems & Deployment": [
            ("https://www.youtube.com/watch?v=7eh4d6sabA0", "End-to-End Machine Learning Pipelines (Programming with Mosh)"),
            ("https://www.youtube.com/watch?v=fqMOX6JJhGo", "Containerizing ML Services with Docker (freeCodeCamp)"),
            ("https://www.youtube.com/watch?v=0sOvCWFmrtA", "Serving Inference APIs with FastAPI (freeCodeCamp)"),
        ],
    }

    course_objs = []
    for c in courses_seed:
        vids = course_video_map.get(c["title"], [])
        m1_url, m1_vtitle = vids[0] if len(vids) > 0 else ("https://www.youtube.com/watch?v=kqtD5dpn9C8", f"Video Lesson: {c['title']} Overview")
        m2_url, m2_vtitle = vids[1] if len(vids) > 1 else (m1_url, "Guided Demo: Real-World Implementation")
        m3_url, m3_vtitle = vids[2] if len(vids) > 2 else (m1_url, "Capstone Review & Next Steps")
        curr_map = COURSE_CURRICULUM_DATA.get(c["title"], {})
        modules = [
            {
                "id": 1,
                "title": curr_map.get(1, {}).get("title") or f"Module 1: Core Concepts of {c['title'].split()[0]}",
                "duration": "45 min",
                "video_title": m1_vtitle,
                "video_url": m1_url,
                "reading": curr_map.get(1, {}).get("reading") or f"Study guide for {c['title']} fundamentals.",
                "transcript": curr_map.get(1, {}).get("transcript") or "",
            },
            {
                "id": 2,
                "title": curr_map.get(2, {}).get("title") or "Module 2: Practical Patterns & Architecture",
                "duration": "60 min",
                "video_title": m2_vtitle,
                "video_url": m2_url,
                "reading": curr_map.get(2, {}).get("reading") or f"Applied implementation guide for {c['title']}.",
                "transcript": curr_map.get(2, {}).get("transcript") or "",
            },
            {
                "id": 3,
                "title": curr_map.get(3, {}).get("title") or "Module 3: Capstone Lab & Assessment",
                "duration": "55 min",
                "video_title": m3_vtitle,
                "video_url": m3_url,
                "reading": curr_map.get(3, {}).get("reading") or f"Capstone review and production checklist for {c['title']}.",
                "transcript": curr_map.get(3, {}).get("transcript") or "",
            },
        ]
        co = Course(
            title=c["title"],
            category=c["category"],
            level=c["level"],
            instructor=c["instructor"],
            duration=c["duration"],
            price=c["price"],
            is_free=c["is_free"],
            description=c["desc"],
            video_url=m1_url,
            skills_taught=c["skills"],
            modules=modules,
            rating=4.8,
            enrolled_count=c["enrolled"],
            is_demo=True,
        )
        db.add(co)
        course_objs.append(co)
    db.flush()

    # 5. 12 Practical Projects (4 Beginner, 4 Intermediate, 4 Advanced — exact prompt titles)
    projects_seed = [
        # BEGINNER
        {
            "title": "Personal Portfolio Website",
            "level": "beginner",
            "category": "Web Development",
            "duration": "1 week",
            "skills": ["HTML", "CSS", "JavaScript", "Responsive Design"],
            "desc": "Design and deploy a responsive personal developer portfolio showcasing bio, skills, projects, and contact form.",
            "objectives": ["Semantic HTML5 structure", "Responsive CSS Grid/Flexbox", "Interactive project filter"],
            "steps": [
                "Design wireframe & hero layout",
                "Build responsive About & Skills sections",
                "Add interactive project showcase cards",
                "Implement contact form validation & deploy",
            ],
        },
        {
            "title": "Student Attendance System",
            "level": "beginner",
            "category": "Programming",
            "duration": "1.5 weeks",
            "skills": ["Python", "SQL", "HTML", "CSS"],
            "desc": "Build a clean attendance tracker allowing instructors to mark daily presence and compute attendance percentages.",
            "objectives": ["Relational data modeling", "CRUD operations", "Percentage threshold alerts"],
            "steps": [
                "Design student and attendance tables",
                "Implement mark-attendance workflow",
                "Calculate per-student attendance percentages",
                "Export summary report",
            ],
        },
        {
            "title": "Basic Calculator",
            "level": "beginner",
            "category": "Web Development",
            "duration": "4 days",
            "skills": ["HTML", "CSS", "JavaScript"],
            "desc": "Create a keyboard-accessible scientific & standard calculator with clean state management and calculation history.",
            "objectives": ["DOM event handling", "Input sanitization", "Keyboard accessibility"],
            "steps": [
                "Build responsive keypad UI",
                "Implement arithmetic & order-of-operations logic",
                "Add keyboard support and edge-case handling (divide by zero)",
                "Add calculation history tape",
            ],
        },
        {
            "title": "To-Do Application",
            "level": "beginner",
            "category": "Web Development",
            "duration": "1 week",
            "skills": ["JavaScript", "HTML", "CSS", "Local Storage"],
            "desc": "Develop a task manager with priority tags, due dates, search filtering, and persistent browser/API storage.",
            "objectives": ["State updates & filtering", "Persistence across refreshes", "Accessible UI controls"],
            "steps": [
                "Create task creation & validation form",
                "Add priority tags, status toggle, and delete actions",
                "Implement filter tabs (All / Active / Completed)",
                "Persist tasks cleanly across page reloads",
            ],
        },
        # INTERMEDIATE
        {
            "title": "Job Portal",
            "level": "intermediate",
            "category": "Full-Stack",
            "duration": "3 weeks",
            "skills": ["React", "FastAPI", "SQL", "REST APIs"],
            "desc": "Build a two-sided job board where employers post roles and candidates filter opportunities and track applications.",
            "objectives": ["Role-based auth", "Search & filter APIs", "Application status pipeline"],
            "steps": [
                "Design Users, Jobs, and Applications schema",
                "Implement JWT authentication & role guards",
                "Build searchable job directory & detail drawer",
                "Add employer applicant shortlisting dashboard",
            ],
        },
        {
            "title": "Student Management System",
            "level": "intermediate",
            "category": "Full-Stack",
            "duration": "2.5 weeks",
            "skills": ["Python", "SQL", "React", "REST APIs"],
            "desc": "Create an academic management platform handling student enrollment, course grades, transcripts, and analytics.",
            "objectives": ["Normalized SQL relationships", "Form validation", "Dashboard analytics charts"],
            "steps": [
                "Model students, courses, and grades in SQL",
                "Build REST endpoints with pagination & search",
                "Create gradebook UI and GPA calculator",
                "Add CSV export and role permissions",
            ],
        },
        {
            "title": "E-Commerce Application",
            "level": "intermediate",
            "category": "Full-Stack",
            "duration": "3 weeks",
            "skills": ["React", "TypeScript", "API Integration", "Tailwind CSS"],
            "desc": "Develop a modern online storefront with product catalog, category filtering, persistent shopping cart, and order summary.",
            "objectives": ["Complex cart state", "Category & price filtering", "Checkout validation flow"],
            "steps": [
                "Build product catalog grid & search bar",
                "Implement persistent cart & quantity controls",
                "Create multi-step checkout form with validation",
                "Add order confirmation & history view",
            ],
        },
        {
            "title": "AI Resume Analyzer",
            "level": "intermediate",
            "category": "Artificial Intelligence",
            "duration": "2 weeks",
            "skills": ["Python", "FastAPI", "NLP", "React"],
            "desc": "Build an intelligent resume parser and scorer that detects missing keywords and suggests ATS improvements.",
            "objectives": ["Text extraction & keyword matching", "Rubric scoring engine", "Actionable UI feedback"],
            "steps": [
                "Create resume text/JSON parser",
                "Build role-based keyword & section scoring engine",
                "Integrate optional LLM feedback with local fallback",
                "Display visual score breakdown & suggestions",
            ],
        },
        # ADVANCED
        {
            "title": "AI Career Recommendation System",
            "level": "advanced",
            "category": "Artificial Intelligence",
            "duration": "4 weeks",
            "skills": ["Python", "Machine Learning", "React", "FastAPI", "SQL"],
            "desc": "Architect an end-to-end career guidance engine combining skill assessments, gap detection, and weighted job matching.",
            "objectives": ["Multi-factor scoring", "Skill gap analytics", "Interactive roadmap visualization"],
            "steps": [
                "Design skill taxonomy & competency matrix",
                "Implement weighted scoring & gap engine",
                "Build interactive radar/bar analytics dashboard",
                "Add personalized project & course recommendations",
            ],
        },
        {
            "title": "Smart Recruitment Platform",
            "level": "advanced",
            "category": "Full-Stack",
            "duration": "4 weeks",
            "skills": ["React", "TypeScript", "Python", "FastAPI", "PostgreSQL", "Docker"],
            "desc": "Engineer a full hiring suite with candidate ranking, portfolio verification, interview scheduling, and analytics.",
            "objectives": ["Candidate-job compatibility ranking", "Secure RBAC", "Real-time pipeline metrics"],
            "steps": [
                "Implement multi-role auth (Candidate, Recruiter, Admin)",
                "Build skill-indexed candidate search & match score",
                "Create portfolio verification & shortlisting workflow",
                "Add recruitment funnel analytics charts",
            ],
        },
        {
            "title": "Machine Learning Prediction System",
            "level": "advanced",
            "category": "Data Science",
            "duration": "3.5 weeks",
            "skills": ["Python", "Scikit-Learn", "Pandas", "FastAPI", "Data Visualization"],
            "desc": "Train, evaluate, and serve a predictive ML model (e.g., placement readiness or churn) via a live interactive web UI.",
            "objectives": ["Feature engineering & cross-validation", "Model serialization", "Explainable prediction API"],
            "steps": [
                "Explore & preprocess training dataset",
                "Train and compare multiple ML models",
                "Serve model predictions via FastAPI endpoint",
                "Visualize feature importance & confidence intervals",
            ],
        },
        {
            "title": "Full-Stack Learning Management System",
            "level": "advanced",
            "category": "Full-Stack",
            "duration": "4 weeks",
            "skills": ["React", "TypeScript", "FastAPI", "SQLAlchemy", "Tailwind CSS"],
            "desc": "Create a scalable LMS supporting course authoring, progress tracking, quizzes, certificates, and admin analytics.",
            "objectives": ["Modular LMS architecture", "Progress & quiz persistence", "Certificate verification codes"],
            "steps": [
                "Design courses, modules, enrollments & quizzes schema",
                "Build interactive course player & lesson tracker",
                "Implement quiz grading & certificate generation",
                "Add instructor & admin completion analytics",
            ],
        },
    ]

    project_objs = []
    for p in projects_seed:
        po = Project(
            title=p["title"],
            level=p["level"],
            category=p["category"],
            description=p["desc"],
            required_skills=p["skills"],
            estimated_duration=p["duration"],
            learning_objectives=p["objectives"],
            steps=p["steps"],
            is_demo=True,
        )
        db.add(po)
        project_objs.append(po)
    db.flush()

    # 6. 15 Demo Job Listings across the 5 Demo Employers
    jobs_seed = [
        (0, "Junior Web Developer", ["HTML", "CSS", "JavaScript", "React", "API Integration"], "Bachelor's in CS/IT", "0-1 years / Fresher", "Bengaluru / Remote", "Full-Time", "₹4.5 - 6.5 LPA (Demo)", "Build responsive web interfaces and integrate REST APIs in an agile AI startup team."),
        (0, "Junior Python & FastAPI Developer", ["Python", "FastAPI", "SQL", "REST APIs", "Git"], "B.Tech / BCA / MCA", "0-1 years / Fresher", "Bengaluru / Remote", "Full-Time", "₹5.0 - 7.5 LPA (Demo)", "Develop backend microservices, database models, and automated tests for SaaS workflows."),
        (0, "AI Product Engineering Intern", ["Python", "AI Engineering", "JavaScript", "Git"], "Pursuing B.Tech / MCA", "Fresher / Intern", "Remote", "Internship", "₹20,000 / month (Demo)", "Prototype AI-assisted workflows, prompt evaluation scripts, and clean demo UIs."),
        (1, "Junior Data Analyst", ["Python", "SQL", "Pandas", "Data Visualization", "Excel"], "Bachelor's in CS/Stats/Math", "0-1 years / Fresher", "Mumbai / Hybrid", "Full-Time", "₹4.8 - 6.8 LPA (Demo)", "Analyze financial product funnels, build SQL dashboards, and surface retention insights."),
        (1, "Full-Stack TypeScript Engineer", ["React", "TypeScript", "Tailwind CSS", "SQL", "REST APIs"], "B.Tech / B.E. CS or IT", "1-2 years", "Mumbai / Remote", "Full-Time", "₹7.0 - 10.0 LPA (Demo)", "Own end-to-end dashboard features using React, TypeScript, and clean REST contracts."),
        (1, "Associate SQL & BI Developer", ["SQL", "Database Design", "Power BI", "Python"], "Bachelor's Degree", "0-1 years / Fresher", "Mumbai", "Full-Time", "₹4.5 - 6.0 LPA (Demo)", "Maintain analytical data marts, optimize queries, and deliver stakeholder reporting."),
        (2, "Cloud & DevOps Trainee", ["Linux", "Docker", "Git", "Python", "AWS"], "B.Tech CS/IT", "0-1 years / Fresher", "Hyderabad", "Full-Time", "₹5.0 - 7.0 LPA (Demo)", "Support containerized deployments, CI/CD pipelines, and cloud infrastructure monitoring."),
        (2, "Junior Backend Java Developer", ["Java", "Spring Boot", "SQL", "REST APIs", "Git"], "B.Tech / BCA / MCA", "0-1 years", "Hyderabad", "Full-Time", "₹4.8 - 6.8 LPA (Demo)", "Build reliable enterprise APIs, write unit tests, and collaborate with frontend teams."),
        (2, "Graduate Software Engineer", ["Python", "JavaScript", "SQL", "Data Structures", "Git"], "B.Tech / B.E. (2025/2026)", "Fresher", "Hyderabad / Hybrid", "Full-Time", "₹5.5 - 7.5 LPA (Demo)", "Rotational engineering program across backend APIs, frontend web apps, and data tooling."),
        (3, "Junior ML & Data Science Associate", ["Python", "Scikit-Learn", "Pandas", "SQL", "Statistics"], "B.Tech AI/DS or CS", "0-1 years", "Pune / Remote", "Full-Time", "₹5.5 - 8.0 LPA (Demo)", "Develop health risk prediction pipelines and validate model fairness metrics."),
        (3, "QA & Test Automation Intern", ["HTML", "CSS", "JavaScript", "Python", "Testing"], "B.Sc / BCA / B.Tech", "Fresher / Intern", "Pune / Remote", "Internship", "₹15,000 / month (Demo)", "Write end-to-end UI test suites and verify API schema compliance before releases."),
        (3, "Associate Full-Stack Developer", ["Python", "React", "FastAPI", "SQL", "Git"], "Bachelor's in CS/IT", "0-1 years", "Pune / Remote", "Full-Time", "₹5.0 - 7.2 LPA (Demo)", "Work across FastAPI backend services and React patient dashboards."),
        (4, "Frontend React Intern", ["HTML", "CSS", "JavaScript", "React", "Tailwind CSS"], "Any CS/Design Degree", "Fresher / Intern", "Remote", "Internship", "₹18,000 / month (Demo)", "Craft responsive SaaS interfaces, micro-animations, and reusable UI components."),
        (4, "UI/UX & Frontend Associate", ["React", "TypeScript", "Figma", "Tailwind CSS", "CSS"], "Bachelor's Degree", "0-1 years", "Remote", "Full-Time", "₹4.5 - 6.5 LPA (Demo)", "Translate design systems into accessible, high-performance web applications."),
        (4, "Junior Web Application Developer", ["HTML", "CSS", "JavaScript", "Git", "REST APIs"], "Bachelor's / Diploma", "0-1 years / Fresher", "Remote", "Full-Time", "₹4.0 - 5.5 LPA (Demo)", "Build client websites, interactive forms, and dynamic API-backed landing pages."),
    ]

    job_objs = []
    for emp_idx, title, req_skills, edu_req, exp_req, loc, emp_type, sal, desc in jobs_seed:
        ep = employer_profiles[emp_idx]
        jo = Job(
            employer_id=ep.id,
            company_name=ep.company_name,
            title=title,
            required_skills=req_skills,
            education_requirement=edu_req,
            experience_requirement=exp_req,
            location=loc,
            employment_type=emp_type,
            salary_range=sal,
            description=desc,
            is_active=True,
            is_demo=True,
            created_at=now - timedelta(days=emp_idx + 1),
        )
        db.add(jo)
        job_objs.append(jo)
    db.flush()

    # 7. 24 Skill Assessment Questions (4 across each of the 6 required categories)
    assessment_questions_seed = [
        # Programming
        ("Programming", "beginner", "What is the time complexity of looking up a key in a Python dictionary (average case)?", ["O(n)", "O(log n)", "O(1)", "O(n^2)"], 2, "Python dicts use hash tables, giving average O(1) lookup time.", "Python"),
        ("Programming", "intermediate", "Which principle ensures a function or module has a single, clear responsibility?", ["Single Responsibility Principle", "Busy Waiting", "Global Mutation", "Tight Coupling"], 0, "SRP keeps code modular, testable, and easy to maintain.", "Clean Code"),
        ("Programming", "intermediate", "What does recursion require to avoid an infinite loop / stack overflow?", ["A global variable", "A base case", "A while(true) loop", "Multiple threads"], 1, "Every recursive function needs a terminating base case.", "Algorithms"),
        ("Programming", "advanced", "Which data structure follows Last-In, First-Out (LIFO) ordering?", ["Queue", "Stack", "Binary Heap", "Hash Set"], 1, "A Stack pushes and pops elements from the top (LIFO).", "Data Structures"),
        # Web Development
        ("Web Development", "beginner", "Which HTTP status code indicates a resource was successfully created?", ["200 OK", "201 Created", "400 Bad Request", "404 Not Found"], 1, "201 Created confirms a POST request created a new resource.", "REST APIs"),
        ("Web Development", "intermediate", "In React, which hook is used to perform side effects such as fetching API data?", ["useState", "useEffect", "useMemo", "useRef"], 1, "useEffect synchronizes a component with external systems like APIs.", "React"),
        ("Web Development", "beginner", "Which CSS layout module is designed primarily for two-dimensional (rows and columns) layouts?", ["Flexbox", "CSS Grid", "Float", "Inline-block"], 1, "CSS Grid controls both rows and columns simultaneously.", "CSS"),
        ("Web Development", "intermediate", "Why should API keys never be stored in frontend React code?", ["They slow down CSS", "Anyone can inspect bundled JS in the browser", "Browsers block strings", "React deletes env vars"], 1, "Client bundles are public; secrets must remain on the backend.", "Security"),
        # Database Management
        ("Database Management", "beginner", "Which SQL clause filters grouped rows after an aggregation like COUNT() or AVG()?", ["WHERE", "HAVING", "ORDER BY", "DISTINCT"], 1, "WHERE filters rows before grouping; HAVING filters groups afterward.", "SQL"),
        ("Database Management", "intermediate", "What is the primary purpose of a database index?", ["Encrypt passwords", "Speed up data retrieval queries", "Delete duplicate tables", "Replace primary keys"], 1, "Indexes allow fast lookups without full table scans.", "SQL"),
        ("Database Management", "beginner", "Which key uniquely identifies each record in a relational table?", ["Foreign Key", "Primary Key", "Composite Index", "View"], 1, "A Primary Key uniquely identifies every row and cannot be NULL.", "Database Design"),
        ("Database Management", "intermediate", "What does a Foreign Key enforce between two tables?", ["Automatic caching", "Referential integrity", "Password hashing", "Schema-less storage"], 1, "Foreign keys ensure referenced parent records exist.", "Database Design"),
        # Communication
        ("Communication", "beginner", "What does the 'STAR' framework stand for in behavioral interviews?", ["Situation, Task, Action, Result", "Skill, Team, Aim, Review", "Start, Test, Apply, Repeat", "System, Tool, API, Release"], 0, "STAR structures clear, outcome-driven answers.", "STAR Method"),
        ("Communication", "intermediate", "When reporting a blocker to a senior engineer or team, what is most effective?", ["Wait until the deadline passes", "State what you tried, the exact error, and proposed options", "Say 'it does not work' with no context", "Rewrite unrelated code"], 1, "Context + attempted steps + clear question speeds up resolution.", "Teamwork"),
        ("Communication", "beginner", "What makes a technical project README effective for recruiters?", ["Only emojis", "Problem statement, architecture, setup steps, and live demo info", "Raw compiler logs", "Unexplained acronyms"], 1, "Recruiters evaluate clarity, impact, and reproducibility.", "Documentation"),
        ("Communication", "intermediate", "In an API design discussion with non-technical stakeholders, how should you frame trade-offs?", ["Use only low-level assembly terms", "Connect technical options to user impact, timeline, and reliability", "Avoid answering questions", "Skip edge cases"], 1, "Translating technical choices into business/user value builds alignment.", "Stakeholder Clarity"),
        # Problem Solving
        ("Problem Solving", "beginner", "When debugging an unexpected API 500 error, what is the best first step?", ["Delete the database", "Inspect backend logs and reproduce with minimal input", "Restart the laptop repeatedly", "Hide the error in UI"], 1, "Reproducing minimally and checking stack traces isolates root cause quickly.", "Debugging"),
        ("Problem Solving", "intermediate", "You need to find if any two numbers in a sorted array sum to target T. Which approach runs in O(n) time?", ["Nested loops O(n^2)", "Two-pointer technique from both ends", "Bubble sort first", "Random guessing"], 1, "Two pointers converge in linear O(n) time with O(1) space.", "Algorithms"),
        ("Problem Solving", "intermediate", "A web dashboard feels slow when filtering 5,000 items on every keystroke. What improves UX cleanly?", ["Debouncing the search input and/or server-side pagination", "Removing search completely", "Doubling polling frequency", "Using synchronous alerts"], 0, "Debouncing and pagination eliminate redundant re-renders and queries.", "Optimization"),
        ("Problem Solving", "advanced", "If a recommendation engine shows poor accuracy for new users with no history, what problem is that?", ["Deadlock", "Cold-start problem", "Buffer overflow", "SQL injection"], 1, "Cold-start occurs when little prior user interaction exists; profile metadata helps bridge it.", "System Design"),
        # Logical Reasoning
        ("Logical Reasoning", "beginner", "Find the next number in the sequence: 3, 6, 12, 24, 48, ?", ["72", "84", "96", "60"], 2, "Each term doubles the previous term: 48 x 2 = 96.", "Patterns"),
        ("Logical Reasoning", "intermediate", "All FastAPI endpoints are Python functions. Some Python functions are async. Which must be true?", ["All FastAPI endpoints are async", "No FastAPI endpoint is async", "Some Python functions are FastAPI endpoints", "Async functions cannot use FastAPI"], 2, "If all A are B, then at least some B are A.", "Deductive Logic"),
        ("Logical Reasoning", "intermediate", "A team completes a sprint module in 6 days with 4 developers. At the same rate, how many days for 3 developers?", ["4.5 days", "8 days", "9 days", "7 days"], 1, "Total work = 6 x 4 = 24 dev-days; 24 / 3 = 8 days.", "Quantitative"),
        ("Logical Reasoning", "advanced", "In a set of 5 tasks where Task B depends on A, C depends on B, and D runs parallel to B after A, what is the minimum sequential depth?", ["4 steps", "3 steps", "2 steps", "5 steps"], 1, "Critical path A -> B -> C has length 3 (D runs alongside B).", "Critical Path"),
    ]

    for cat, diff, qtext, opts, corr, expl, tag in assessment_questions_seed:
        db.add(
            AssessmentQuestion(
                category=cat,
                difficulty=diff,
                question_text=qtext,
                options=opts,
                correct_option=corr,
                explanation=expl,
                skill_tag=tag,
            )
        )

    # 8. 24 Interview Questions (Technical, HR, Aptitude, Coding across all 6 categories)
    interview_questions_seed = [
        ("Python", "technical", "medium", "What is the difference between a Python list and a tuple?", ["Lists are mutable; tuples are immutable", "Tuples are always slower", "Lists only store integers", "There is no difference"], 0, "Lists can be modified after creation, whereas tuples are immutable and hashable when containing immutable items.", "Lists are mutable dynamic arrays; tuples are immutable sequences."),
        ("Python", "technical", "medium", "What does a Python decorator do?", ["Deletes unused variables", "Wraps a function to extend its behavior without modifying its source", "Compiles Python to C", "Formats CSS"], 1, "Decorators take a callable and return an enhanced callable.", "A decorator is a higher-order function that wraps another function to add logging, auth, or timing."),
        ("Python", "coding", "medium", "Write/select the optimal logic to count word frequencies in a string list.", ["Use collections.Counter(words)", "Sort and multiply lengths", "Convert to float", "Use nested while loops with sleep"], 0, "Counter counts hashable objects in O(n) time cleanly.", "from collections import Counter; counts = Counter(words)"),
        ("Python", "technical", "easy", "How does 'is' differ from '==' in Python?", ["'is' checks object identity; '==' checks value equality", "They are identical", "'==' checks memory address", "'is' only works for strings"], 0, "'is' compares memory identity (id()), while '==' compares values.", "'is' checks if two references point to the exact same object in memory."),
        ("Java", "technical", "medium", "Why is String immutable in Java?", ["For thread safety, security, and String Pool caching", "Because Java has no heap", "To prevent loops", "Only for arrays"], 0, "Immutability enables String interning and safe sharing across threads.", "Java Strings are immutable for security (URLs/DB creds), thread-safety, and String Pool efficiency."),
        ("Java", "technical", "easy", "What is the difference between an interface and an abstract class in Java?", ["A class can implement multiple interfaces but extend only one abstract class", "Interfaces cannot have methods", "Abstract classes cannot have constructors", "Both are identical"], 0, "Java supports multiple interface implementation and single class inheritance.", "Interfaces define contracts (multiple allowed); abstract classes share state/constructors (single inheritance)."),
        ("Java", "coding", "medium", "Which Java collection maintains insertion order and prevents duplicates?", ["HashSet", "LinkedHashSet", "PriorityQueue", "ArrayList"], 1, "LinkedHashSet combines hash uniqueness with a doubly-linked list for insertion order.", "Use LinkedHashSet<T> when you need unique elements while preserving insertion order."),
        ("Java", "technical", "medium", "What is JVM garbage collection?", ["Manual pointer deletion", "Automatic reclamation of heap memory from unreachable objects", "Compiling bytecode to SQL", "Clearing browser cache"], 1, "JVM GC automatically frees memory occupied by unreferenced objects.", "The JVM Garbage Collector identifies unreachable objects on the heap and reclaims memory."),
        ("Web Development", "technical", "medium", "What is CORS and why do browsers enforce it?", ["Cross-Origin Resource Sharing restricts unauthorized cross-domain API reads", "A CSS preprocessor", "A database join", "A React hook"], 0, "CORS protects users by requiring server opt-in headers for cross-origin browser requests.", "CORS is a browser security policy requiring explicit Access-Control-Allow-Origin headers from APIs."),
        ("Web Development", "technical", "easy", "What is the Virtual DOM in React?", ["A lightweight in-memory representation of the UI for efficient diffing", "A cloud database", "A browser plugin", "A CSS reset file"], 0, "React diffs virtual trees and batches minimal updates to the real DOM.", "React uses a Virtual DOM to compute minimal DOM mutations before updating the browser."),
        ("Web Development", "coding", "medium", "Which HTTP method is idempotent and replaces an entire resource?", ["POST", "PUT", "CONNECT", "PATCH"], 1, "PUT replaces the target representation idempotently; POST is non-idempotent.", "PUT is idempotent and updates/replaces the full resource at the target URI."),
        ("Web Development", "technical", "hard", "How do JWT access tokens remain stateless on the backend?", ["By storing sessions in localStorage", "By cryptographically signing claims so the server verifies without DB session lookup", "By disabling HTTPS", "By using cookies only"], 1, "Signature verification proves integrity without server-side session storage.", "JWTs carry signed header.payload.signature claims verified via a secret or public key."),
        ("SQL", "technical", "easy", "What is the difference between INNER JOIN and LEFT JOIN?", ["LEFT JOIN keeps all rows from the left table even without matches", "INNER JOIN keeps unmatched rows", "LEFT JOIN deletes nulls", "No difference"], 0, "LEFT JOIN preserves every left-table row, filling unmatched right columns with NULL.", "INNER JOIN returns only matching pairs; LEFT JOIN keeps all left rows plus matched right rows."),
        ("SQL", "coding", "medium", "Which query finds the second highest salary in an Employees table?", ["SELECT MAX(salary) FROM Employees WHERE salary < (SELECT MAX(salary) FROM Employees)", "SELECT MIN(salary) FROM Employees", "SELECT TOP 2 salary", "DELETE FROM Employees"], 0, "Filtering strictly below MAX(salary) and taking MAX returns the second highest.", "Use MAX(salary) WHERE salary < (SELECT MAX(salary) FROM Employees) or DENSE_RANK()."),
        ("SQL", "technical", "medium", "What are ACID properties in relational databases?", ["Atomicity, Consistency, Isolation, Durability", "Access, Cache, Index, Data", "Async, Commit, Insert, Delete", "None of these"], 0, "ACID guarantees reliable transactions even under concurrent failures.", "ACID stands for Atomicity, Consistency, Isolation, and Durability."),
        ("SQL", "technical", "medium", "When should you avoid over-indexing a table?", ["When write/insert/update throughput is high", "Never", "When reading 1 row", "Only on primary keys"], 0, "Every INSERT/UPDATE must update indexes, slowing write-heavy workloads.", "Too many indexes slow down INSERT, UPDATE, and DELETE operations due to index maintenance."),
        ("Data Structures", "technical", "medium", "What is the worst-case time complexity of Binary Search on a sorted array?", ["O(n)", "O(log n)", "O(1)", "O(n log n)"], 1, "Binary search halves the search space each comparison: O(log n).", "Binary search halves the interval each step, yielding O(log n) time."),
        ("Data Structures", "coding", "medium", "Which data structure is best suited for Breadth-First Search (BFS) on a graph?", ["Stack", "Queue", "Binary Search Tree", "Trie"], 1, "BFS visits nodes level by level using a FIFO Queue.", "Use a FIFO Queue to explore neighbors level-by-level in BFS."),
        ("Data Structures", "technical", "hard", "How do you detect a cycle in a linked list in O(1) extra space?", ["Floyd's Tortoise and Hare (slow & fast pointers)", "Sorting the list", "Copying to a second array", "Binary search"], 0, "Slow moves 1 step, fast moves 2 steps; they meet if a cycle exists.", "Use Floyd's two-pointer algorithm: if fast meets slow, a cycle exists in O(n) time and O(1) space."),
        ("Data Structures", "aptitude", "medium", "A hash table has load factor 0.75. What happens when capacity is exceeded?", ["Resizing and rehashing into a larger bucket array", "It crashes permanently", "It turns into a stack", "Values are overwritten randomly"], 0, "Dynamic hash tables double capacity and rehash entries to keep O(1) lookup.", "The hash table resizes (usually 2x) and rehashes keys to maintain low collision rates."),
        ("Communication Skills", "hr", "easy", "How should you answer 'Tell me about yourself' in a tech interview?", ["Present-Past-Future: current role/skills, key projects, and why this role fits", "Recite your entire birth history", "Say 'read my resume'", "List hobbies for 10 minutes"], 0, "Present-Past-Future keeps the pitch crisp, relevant, and under 90 seconds.", "Structure it as Present (skills/focus), Past (projects/impact), and Future (why this opportunity excites you)."),
        ("Communication Skills", "hr", "medium", "How do you handle a situation where you disagree with a teammate on implementation?", ["Focus on objective criteria, prototypes/benchmarks, and shared user goals", "Refuse to merge code", "Escalate immediately without talking", "Ignore their feedback"], 0, "Data-driven, respectful trade-off discussions build strong engineering culture.", "Listen first, compare options against reliability/maintainability criteria, and align on a testable decision."),
        ("Communication Skills", "hr", "medium", "What is a strong way to describe a project weakness or failure?", ["Own what happened, explain the root cause, and share the concrete process fix", "Blame teammates", "Claim you never made mistakes", "Skip the question"], 0, "Ownership and learning velocity are top signals for early-career engineers.", "State the mistake concisely, highlight what you learned, and describe how you prevented recurrence."),
        ("Communication Skills", "aptitude", "easy", "If 5 developers review 20 pull requests in 4 hours, how many PRs can 8 developers review in 6 hours at the same rate?", ["48 PRs", "32 PRs", "40 PRs", "50 PRs"], 0, "Rate = 20 / (5 x 4) = 1 PR per dev-hour. 8 x 6 x 1 = 48 PRs.", "1 PR per dev-hour -> 8 devs x 6 hours = 48 PRs."),
    ]

    for cat, qtype, diff, qtext, opts, corr, expl, sample in interview_questions_seed:
        db.add(
            InterviewQuestion(
                category=cat,
                question_type=qtype,
                difficulty=diff,
                question_text=qtext,
                options=opts,
                correct_option=corr,
                explanation=expl,
                sample_answer=sample,
            )
        )

    # 9. Seed activity for the primary student (Aarav Sharma) and sample peers
    primary_student = student_users[0]

    # Primary student assessment
    sa1 = SkillAssessment(
        user_id=primary_student.id,
        profile_snapshot={
            "name": "Aarav Sharma",
            "education": "B.Tech Computer Science",
            "department": "Computer Science & Engineering",
            "current_year": "3rd Year",
            "technical_skills": ["Python", "HTML", "CSS", "JavaScript", "SQL", "Git"],
            "career_interests": ["Full-Stack Development", "AI Engineering"],
            "experience_level": "Beginner",
            "preferred_job_role": "Junior Full-Stack Developer",
        },
        status="completed",
        started_at=now - timedelta(days=5),
        completed_at=now - timedelta(days=5),
    )
    db.add(sa1)
    db.flush()

    db.add(
        AssessmentResult(
            assessment_id=sa1.id,
            user_id=primary_student.id,
            overall_score=74,
            category_scores={
                "Programming": 80,
                "Web Development": 75,
                "Database Management": 70,
                "Communication": 78,
                "Problem Solving": 72,
                "Logical Reasoning": 69,
            },
            strengths=["Programming (80%)", "Communication (78%)", "Web Development (75%)"],
            weaknesses=["Logical Reasoning (69%)", "Database Management (70%)"],
            missing_skills=["React", "API Integration", "TypeScript", "Docker"],
            recommended_courses=[course_objs[1].id, course_objs[4].id, course_objs[3].id],
            recommended_projects=[project_objs[4].id, project_objs[6].id, project_objs[7].id],
            suggested_career_paths=["Junior Full-Stack Developer", "Junior Python & FastAPI Developer", "Frontend React Intern"],
            ai_summary=(
                "Demo AI Analysis for Aarav Sharma: With an overall score of 74% targeting Junior Full-Stack Developer, "
                "you demonstrate solid foundational readiness. Your strongest capabilities are in Programming and Communication, "
                "while building React + API integration fluency will raise your job match scores above 85%."
            ),
            created_at=now - timedelta(days=5),
        )
    )

    # Enrollments for primary student & peers
    db.add(
        Enrollment(
            user_id=primary_student.id,
            course_id=course_objs[0].id,
            progress_percent=100,
            completed_lessons=[1, 2, 3],
            quiz_score=92,
            completed=True,
            certificate_code="SB-DEMO-PY101-2026",
            enrolled_at=now - timedelta(days=14),
            completed_at=now - timedelta(days=6),
        )
    )
    db.add(
        Enrollment(
            user_id=primary_student.id,
            course_id=course_objs[1].id,
            progress_percent=33,
            completed_lessons=[1],
            completed=False,
            enrolled_at=now - timedelta(days=3),
        )
    )
    for st in student_users[1:6]:
        db.add(
            Enrollment(
                user_id=st.id,
                course_id=course_objs[0].id,
                progress_percent=100,
                completed_lessons=[1, 2, 3],
                quiz_score=88,
                completed=True,
                certificate_code=f"SB-DEMO-{st.id}-PY",
                enrolled_at=now - timedelta(days=20),
                completed_at=now - timedelta(days=10),
            )
        )

    # Project submissions (primary student has 1 completed/reviewed & 1 in progress)
    db.add(
        ProjectSubmission(
            user_id=primary_student.id,
            project_id=project_objs[0].id,  # Personal Portfolio Website
            status="reviewed",
            progress_percent=100,
            completed_steps=[0, 1, 2, 3],
            repo_url="https://github.com/demo-aarav-sharma/portfolio-site",
            live_url="https://aarav-portfolio-demo.example.com",
            notes="Built responsive layout with dark mode and interactive project filter.",
            admin_feedback="Clean layout and solid mobile responsiveness. Great starter portfolio!",
            submitted_at=now - timedelta(days=7),
        )
    )
    db.add(
        ProjectSubmission(
            user_id=primary_student.id,
            project_id=project_objs[4].id,  # Job Portal
            status="in_progress",
            progress_percent=50,
            completed_steps=[0, 1],
            repo_url="https://github.com/demo-aarav-sharma/job-portal-mvp",
            notes="Completed schema and JWT auth; building React job search filter next.",
        )
    )
    for idx, st in enumerate(student_users[1:5]):
        db.add(
            ProjectSubmission(
                user_id=st.id,
                project_id=project_objs[idx + 4].id,
                status="submitted",
                progress_percent=100,
                completed_steps=[0, 1, 2, 3],
                repo_url=f"https://github.com/demo-student-{st.id}/capstone",
                notes="Completed all milestones and verified locally.",
                submitted_at=now - timedelta(days=3 + idx),
            )
        )

    # Primary student resume
    db.add(
        Resume(
            user_id=primary_student.id,
            title="Aarav Sharma — Full-Stack Developer Resume",
            template="modern",
            personal_info={
                "full_name": "Aarav Sharma",
                "email": "student@skillbridge.ai",
                "phone": "+91 98765 43210",
                "location": "Bengaluru, India",
                "headline": "Junior Full-Stack & AI Developer",
                "github": "github.com/demo-aarav-sharma",
                "linkedin": "linkedin.com/in/demo-aarav-sharma",
            },
            education=[
                {
                    "degree": "B.Tech in Computer Science & Engineering",
                    "institution": "National Institute of Technology (Demo)",
                    "year": "2023 - 2027",
                    "score": "8.6 CGPA",
                }
            ],
            skills=["Python", "HTML", "CSS", "JavaScript", "SQL", "Git", "REST APIs"],
            projects=[
                {
                    "title": "Personal Portfolio Website",
                    "tech": "HTML, CSS, JavaScript",
                    "description": "Designed and deployed a responsive personal portfolio with project filtering and dark mode.",
                },
                {
                    "title": "Job Portal MVP (In Progress)",
                    "tech": "React, FastAPI, SQL",
                    "description": "Implementing role-based authentication, searchable job listings, and status tracking.",
                },
            ],
            certifications=["Python Programming Foundations — SkillBridge AI (Demo)"],
            experience=[
                {
                    "role": "Campus Web Developer Volunteer",
                    "org": "College Tech Club (Demo)",
                    "duration": "Jan 2026 - Present",
                    "highlights": "Maintained event registration pages and improved mobile usability for 400+ students.",
                }
            ],
            achievements=["Top 10 Finalist — Campus Innovation Hackathon 2026 (Demo)"],
            ai_summary=(
                "Motivated Junior Full-Stack & AI Developer with hands-on proficiency in Python, JavaScript, SQL, and Git. "
                "Built responsive web applications and RESTful services, seeking an internship or entry-level engineering role."
            ),
            quality_score=86,
            analysis={
                "missing_sections": [],
                "suggestions": ["Add React and TypeScript projects once completed to increase frontend match scores."],
                "suggested_keywords": ["React", "TypeScript", "Unit Testing"],
                "ats_readiness": "Strong",
                "mode": "demo_intelligence",
            },
        )
    )

    # Sample Job Applications
    db.add(
        JobApplication(
            job_id=job_objs[1].id,  # Junior Python & FastAPI Developer at NovaStack Labs
            student_id=primary_student.id,
            status="shortlisted",
            match_score=82,
            cover_note="Excited to apply my Python, SQL, and FastAPI fundamentals to NovaStack Labs.",
            applied_at=now - timedelta(days=4),
        )
    )
    db.add(
        JobApplication(
            job_id=job_objs[0].id,  # Junior Web Developer
            student_id=primary_student.id,
            status="saved",
            match_score=76,
            cover_note="",
            applied_at=now - timedelta(days=2),
        )
    )
    db.add(
        JobApplication(
            job_id=job_objs[0].id,
            student_id=student_users[1].id,
            status="interview",
            match_score=94,
            cover_note="Experienced with React, TypeScript, and REST APIs.",
            applied_at=now - timedelta(days=6),
        )
    )
    db.add(
        JobApplication(
            job_id=job_objs[4].id,
            student_id=student_users[1].id,
            status="offered",
            match_score=92,
            cover_note="Strong TypeScript and Tailwind CSS portfolio.",
            applied_at=now - timedelta(days=10),
        )
    )
    db.add(
        JobApplication(
            job_id=job_objs[9].id,
            student_id=student_users[3].id,
            status="offered",
            match_score=95,
            cover_note="Completed ML prediction pipeline capstone.",
            applied_at=now - timedelta(days=9),
        )
    )

    # Sample Interview Session
    db.add(
        InterviewSession(
            user_id=primary_student.id,
            category="Python",
            mode="practice",
            questions_answered=4,
            correct_count=3,
            score=75,
            answers_detail=[],
            feedback="Solid Python fundamentals (75%). Review decorator patterns for full marks.",
            created_at=now - timedelta(days=3),
        )
    )

    # Sample Support Tickets
    db.add(
        SupportTicket(
            user_id=primary_student.id,
            category="Course Issues",
            subject="How to download demo course certificate?",
            description="I finished Python Programming Foundations and want to verify where my certificate code appears.",
            status="resolved",
            priority="normal",
            admin_reply="Your certificate code SB-DEMO-PY101-2026 is visible on the course card and can be printed directly from the Learning Hub.",
            created_at=now - timedelta(days=4),
        )
    )
    db.add(
        SupportTicket(
            user_id=student_users[2].id,
            category="Job Application Issues",
            subject="Updating skills before re-calculating job match",
            description="Will updating my profile skills immediately refresh my job match scores?",
            status="in_progress",
            priority="normal",
            admin_reply="Yes! Job match scores are computed dynamically from your latest profile skills and completed projects.",
            created_at=now - timedelta(days=1),
        )
    )

    # Notifications for primary student
    db.add(
        Notification(
            user_id=primary_student.id,
            title="Application Shortlisted (Demo)",
            message="NovaStack Labs (Demo) shortlisted your application for Junior Python & FastAPI Developer.",
            link="/jobs",
            is_read=False,
        )
    )
    db.add(
        Notification(
            user_id=primary_student.id,
            title="Project Reviewed",
            message="Your 'Personal Portfolio Website' project received mentor feedback.",
            link="/projects",
            is_read=False,
        )
    )

    db.commit()
    seed_marketplace_and_teams(db)
    seed_course_videos(db)
    seed_module_quizzes(db)


def seed_course_videos(db: Session) -> None:
    """Backfill verified educational YouTube video URLs onto any existing demo courses/modules missing video_url."""
    fallback_by_title = {
        "Python Programming Foundations": [
            ("https://www.youtube.com/watch?v=kqtD5dpn9C8", "Python Foundations in 1 Hour (Programming with Mosh)"),
            ("https://www.youtube.com/watch?v=Ej_02ICOIgs", "Object-Oriented Programming with Python (freeCodeCamp)"),
            ("https://www.youtube.com/watch?v=rfscVS0vtbw", "Full Python Concepts & Capstone Walkthrough (freeCodeCamp)"),
        ],
        "Modern React & TypeScript Bootcamp": [
            ("https://www.youtube.com/watch?v=bMknfKXIFA8", "React Components, State & Hooks (freeCodeCamp)"),
            ("https://www.youtube.com/watch?v=30LWjhZzg50", "TypeScript Fundamentals & Typing Props (freeCodeCamp)"),
            ("https://www.youtube.com/watch?v=ft30zcMlFao", "Modern UI Styling with Tailwind CSS (freeCodeCamp)"),
        ],
        "HTML, CSS & Responsive Web Design": [
            ("https://www.youtube.com/watch?v=mU6anWqZJcc", "HTML5 & CSS3 From Scratch (freeCodeCamp)"),
            ("https://www.youtube.com/watch?v=srvUrASNj0s", "Responsive Web Design & Media Queries (freeCodeCamp)"),
            ("https://www.youtube.com/watch?v=PkZNo7MFNFg", "Interactive Web Pages with JavaScript (freeCodeCamp)"),
        ],
        "SQL & Relational Database Engineering": [
            ("https://www.youtube.com/watch?v=7S_tz1z_5bA", "SQL Queries, Filtering & Joins (Programming with Mosh)"),
            ("https://www.youtube.com/watch?v=ztHopE5Wnpc", "Relational Database Design & Normalization (freeCodeCamp)"),
            ("https://www.youtube.com/watch?v=qw--VYLpxG4", "PostgreSQL & Indexing Deep Dive (freeCodeCamp)"),
        ],
        "FastAPI & Scalable REST APIs": [
            ("https://www.youtube.com/watch?v=-MTSQjw5DrM", "RESTful API Principles in 100 Seconds (Fireship)"),
            ("https://www.youtube.com/watch?v=0sOvCWFmrtA", "Python API Development with FastAPI (freeCodeCamp)"),
            ("https://www.youtube.com/watch?v=HXV3zeQKqGY", "Database Persistence & SQL Integration (freeCodeCamp)"),
        ],
        "Applied Artificial Intelligence & Prompt Systems": [
            ("https://www.youtube.com/watch?v=_ZvnD73m40o", "Prompt Engineering & LLM Best Practices (freeCodeCamp)"),
            ("https://www.youtube.com/watch?v=lG7Uxts9SXs", "Building LLM Workflows with LangChain (freeCodeCamp)"),
            ("https://www.youtube.com/watch?v=7eh4d6sabA0", "Evaluating AI & ML Systems (Programming with Mosh)"),
        ],
        "Data Science with Pandas & Scikit-Learn": [
            ("https://www.youtube.com/watch?v=vmEHCJofslg", "Pandas DataFrames, Filtering & GroupBy (Keith Galli)"),
            ("https://www.youtube.com/watch?v=r-uOLxNrNk8", "Data Analysis with NumPy & Pandas (freeCodeCamp)"),
            ("https://www.youtube.com/watch?v=pqNCD_5r0IU", "Machine Learning with Scikit-Learn (freeCodeCamp)"),
        ],
        "Git, GitHub & Collaborative Engineering": [
            ("https://www.youtube.com/watch?v=RGOj5yH7evk", "Git & GitHub Core Workflow (freeCodeCamp)"),
            ("https://www.youtube.com/watch?v=R8_veQiYBjI", "CI/CD Pipelines with GitHub Actions (TechWorld with Nana)"),
            ("https://www.youtube.com/watch?v=8hly31xKli0", "Clean Problem Solving & Code Reviews (freeCodeCamp)"),
        ],
        "Technical Communication & Interview Storytelling": [
            ("https://www.youtube.com/watch?v=HAnw168huqA", "Think Fast, Talk Smart: Communication (Stanford GSB)"),
            ("https://www.youtube.com/watch?v=PuZw3PEECIU", "Mastering the STAR Interview Method (Indeed)"),
            ("https://www.youtube.com/watch?v=dRqN4BuhCHU", "Behavioral Answers for Technical Roles (Interview Query)"),
        ],
        "Machine Learning Systems & Deployment": [
            ("https://www.youtube.com/watch?v=7eh4d6sabA0", "End-to-End Machine Learning Pipelines (Programming with Mosh)"),
            ("https://www.youtube.com/watch?v=fqMOX6JJhGo", "Containerizing ML Services with Docker (freeCodeCamp)"),
            ("https://www.youtube.com/watch?v=0sOvCWFmrtA", "Serving Inference APIs with FastAPI (freeCodeCamp)"),
        ],
    }

    changed = False
    for course in db.query(Course).all():
        vids = fallback_by_title.get(course.title)
        if not vids:
            continue
        if not course.video_url:
            course.video_url = vids[0][0]
            changed = True
        mods = [dict(m) for m in (course.modules or [])]
        mods_changed = False
        for idx, mod in enumerate(mods):
            if "video_url" not in mod or not mod.get("video_url"):
                v_url, v_title = vids[min(idx, len(vids) - 1)]
                mod["video_url"] = v_url
                if str(mod.get("video_title", "")).startswith(("Video Walkthrough:", "Guided Demo:", "Capstone Review")):
                    mod["video_title"] = v_title
                mods_changed = True
        if mods_changed:
            course.modules = mods
            changed = True
    if changed:
        db.commit()


def seed_marketplace_and_teams(db: Session) -> None:
    """Idempotently seed Skill Swap Marketplace & AI Team Formation Lab demo data."""
    now = datetime.now(timezone.utc)
    students = db.query(User).filter(User.role == "student").order_by(User.id.asc()).all()
    if len(students) < 2:
        return

    availabilities = [
        "Weekends",
        "Weekdays Evening",
        "Flexible",
        "Weekends",
        "Weekdays Evening",
        "Weekends",
        "Mornings",
        "Flexible",
        "Weekdays Evening",
        "Weekends",
    ]
    for idx, stu in enumerate(students):
        if stu.student_profile and not stu.student_profile.availability:
            stu.student_profile.availability = availabilities[idx % len(availabilities)]

    if db.query(SkillSwapListing).count() == 0:
        by_email = {u.email: u for u in students}
        aarav = by_email.get("student@skillbridge.ai", students[0])
        priya = by_email.get("priya.nair@demo.skillbridge.ai", students[1])
        rohan = by_email.get("rohan.verma@demo.skillbridge.ai", students[min(2, len(students) - 1)])
        ananya = by_email.get("ananya.iyer@demo.skillbridge.ai", students[min(3, len(students) - 1)])
        kabir = by_email.get("kabir.mehta@demo.skillbridge.ai", students[min(4, len(students) - 1)])
        sneha = by_email.get("sneha.patel@demo.skillbridge.ai", students[min(5, len(students) - 1)])
        vikram = by_email.get("vikram.rao@demo.skillbridge.ai", students[min(6, len(students) - 1)])
        arjun = by_email.get("arjun.das@demo.skillbridge.ai", students[min(8, len(students) - 1)])

        listings_seed = [
            (
                aarav,
                "Python",
                "Intermediate",
                "UI Design",
                "Beginner",
                "Weekends",
                "1-on-1 Video",
                "Happy to teach Python fundamentals, FastAPI basics, and clean scripting in exchange for UI design & Figma critique.",
            ),
            (
                sneha,
                "UI Design",
                "Advanced",
                "Python",
                "Beginner",
                "Weekends",
                "Pair Coding",
                "Can mentor on Figma wireframes, Tailwind CSS, and component layout systems in return for Python backend lessons.",
            ),
            (
                priya,
                "React",
                "Advanced",
                "Docker",
                "Intermediate",
                "Weekdays Evening",
                "Pair Coding",
                "Teaching React hooks, TypeScript state patterns, and REST integration. Looking to sharpen container workflows.",
            ),
            (
                ananya,
                "Machine Learning",
                "Intermediate",
                "React",
                "Beginner",
                "Flexible",
                "1-on-1 Video",
                "Walkthroughs on Pandas, Scikit-Learn, and model evaluation in exchange for frontend React fundamentals.",
            ),
            (
                rohan,
                "Java",
                "Intermediate",
                "JavaScript",
                "Beginner",
                "Weekdays Evening",
                "1-on-1 Video",
                "Core Java OOP, Spring Boot REST endpoints, and SQL joins. Want to practice modern interactive JavaScript.",
            ),
            (
                kabir,
                "Data Structures",
                "Intermediate",
                "SQL",
                "Beginner",
                "Weekends",
                "Async + Review",
                "DSA problem-solving and recursion coaching in exchange for relational SQL schema and query practice.",
            ),
            (
                vikram,
                "SQL",
                "Advanced",
                "Python",
                "Intermediate",
                "Mornings",
                "1-on-1 Video",
                "Analytical SQL, window functions, and Power BI dashboards in return for Python automation scripts.",
            ),
            (
                arjun,
                "Docker",
                "Intermediate",
                "Scikit-Learn",
                "Beginner",
                "Flexible",
                "Pair Coding",
                "Containerizing FastAPI/React apps and Linux deployment fundamentals in exchange for ML model training basics.",
            ),
        ]

        created_listings = []
        for u, teach, t_lvl, learn, l_lvl, avail, fmt, desc in listings_seed:
            item = SkillSwapListing(
                user_id=u.id,
                teach_skill=teach,
                teach_level=t_lvl,
                learn_skill=learn,
                learn_level=l_lvl,
                availability=avail,
                session_format=fmt,
                description=desc,
                is_active=True,
                is_demo=True,
            )
            db.add(item)
            created_listings.append(item)
        db.flush()

        # Sample completed exchange (already awarded 10 credits to both Aarav & Ananya)
        completed_ex = SkillExchange(
            listing_id=created_listings[3].id,
            proposer_id=aarav.id,
            recipient_id=ananya.id,
            offered_skill="Python",
            requested_skill="Machine Learning",
            proposed_schedule="Weekends • Sat 5 PM",
            message="Would love to trade Python API patterns for a Scikit-Learn model evaluation walkthrough!",
            status="completed",
            proposer_confirmed=True,
            recipient_confirmed=True,
            credits_awarded=True,
            credit_amount=10,
            proposer_confirmed_at=now - timedelta(days=2),
            recipient_confirmed_at=now - timedelta(days=2),
            completed_at=now - timedelta(days=2),
        )
        db.add(completed_ex)
        db.flush()

        for participant in (aarav, ananya):
            if participant.student_profile:
                participant.student_profile.learning_credits = (participant.student_profile.learning_credits or 0) + 10
            db.add(
                CreditTransaction(
                    user_id=participant.id,
                    exchange_id=completed_ex.id,
                    amount=10,
                    tx_type="skill_swap_completion",
                    reason=f"Verified Skill Swap completed: Python ↔ Machine Learning",
                )
            )

        # Sample incoming pending exchange for Aarav from Sneha (UI Design ↔ Python)
        pending_ex = SkillExchange(
            listing_id=created_listings[0].id,
            proposer_id=sneha.id,
            recipient_id=aarav.id,
            offered_skill="UI Design",
            requested_skill="Python",
            proposed_schedule="Weekends • Sun 11 AM",
            message="Hi Aarav! I can teach you Figma & UI Design systems in exchange for Python backend lessons.",
            status="pending",
            proposer_confirmed=False,
            recipient_confirmed=False,
            credits_awarded=False,
            credit_amount=10,
        )
        db.add(pending_ex)

    if db.query(ProjectTeam).count() == 0:
        by_email = {u.email: u for u in students}
        aarav = by_email.get("student@skillbridge.ai", students[0])
        priya = by_email.get("priya.nair@demo.skillbridge.ai", students[min(1, len(students) - 1)])
        ananya = by_email.get("ananya.iyer@demo.skillbridge.ai", students[min(3, len(students) - 1)])
        sneha = by_email.get("sneha.patel@demo.skillbridge.ai", students[min(5, len(students) - 1)])
        proj = db.query(Project).filter(Project.title == "AI Career Recommendation System").first()

        demo_team = ProjectTeam(
            creator_id=aarav.id,
            project_id=proj.id if proj else None,
            project_title="AI Career Recommendation System",
            team_name="BridgeBuilders Cohort (Demo)",
            description="Cross-functional student squad combining Python/SQL, React/TypeScript, UI design, and ML scoring.",
            required_skills=["Python", "Machine Learning", "React", "FastAPI", "SQL"],
            covered_skills=["Python", "Machine Learning", "React", "FastAPI", "SQL"],
            missing_skills=[],
            schedule="Weekends",
            learning_goal="Ship an explainable career recommendation MVP with full-stack integration.",
            coverage_score=100,
            matching_mode="transparent_algorithm",
            ai_summary="Balanced 4-member squad covering 100% of required skills with complementary frontend, backend, and ML strengths.",
            is_demo=True,
        )
        db.add(demo_team)
        db.flush()

        members_seed = [
            (aarav, "Python & SQL Integrator", ["Python", "SQL"], ["Python", "SQL"], 86, "Strong Python & SQL core; aligns with Weekends schedule and Full-Stack learning goal."),
            (priya, "Full-Stack React & FastAPI Lead", ["React", "FastAPI"], ["React", "FastAPI"], 94, "Covers React + FastAPI requirements with Job-Ready proficiency."),
            (ananya, "ML & Scoring Engineer", ["Python", "Scikit-Learn", "FastAPI"], ["Machine Learning"], 92, "Brings Scikit-Learn predictive modeling to cover ML requirements."),
            (sneha, "Frontend & UI Experience Lead", ["React", "JavaScript", "Figma"], ["React"], 85, "Adds UI/UX craft and React component architecture on Weekends."),
        ]
        for member_user, role_title, matched, comp, score, expl in members_seed:
            db.add(
                ProjectTeamMember(
                    team_id=demo_team.id,
                    user_id=member_user.id,
                    assigned_role=role_title,
                    matched_skills=matched,
                    complementary_skills=comp,
                    compatibility_score=score,
                    explanation=expl,
                )
            )

    db.commit()


def seed_module_quizzes(db: Session) -> None:
    """
    Idempotently upgrade generic legacy module readings/quizzes and ensure every
    module across every course has a dedicated ModuleQuiz record grounded in
    that module's transcript/lesson content.
    """
    courses = db.query(Course).all()
    if not courses:
        return

    changed = False
    for course in courses:
        curr_map = COURSE_CURRICULUM_DATA.get(course.title, {})
        mods = [dict(m) for m in (course.modules or [])]
        mods_updated = False

        for mod in mods:
            mid = int(mod.get("id", 0))
            if not mid:
                continue
            spec = curr_map.get(mid)

            # Remove legacy hardcoded single-question placeholder from course.modules
            if "quiz" in mod:
                mod.pop("quiz", None)
                mods_updated = True

            if spec:
                old_reading = str(mod.get("reading") or "")
                is_legacy_reading = (
                    not old_reading
                    or old_reading.startswith("Structured study guide covering core principles")
                    or old_reading.startswith("Hands-on walkthrough explaining clean code structure")
                    or old_reading.startswith("Final review notes, common interview questions")
                )
                if is_legacy_reading:
                    mod["title"] = spec["title"]
                    mod["reading"] = spec["reading"]
                    mods_updated = True
                if not mod.get("transcript"):
                    mod["transcript"] = spec["transcript"]
                    mods_updated = True

            existing_quiz = (
                db.query(ModuleQuiz)
                .filter(ModuleQuiz.course_id == course.id, ModuleQuiz.module_id == mid)
                .first()
            )
            if existing_quiz:
                continue

            v_url = str(mod.get("video_url") or course.video_url or "").strip()
            if spec:
                ok, cleaned, _ = validate_quiz_questions(spec["questions"], min_questions=5, max_questions=10)
                if ok:
                    transcript_txt = str(mod.get("transcript") or spec["transcript"])
                    reading_txt = str(mod.get("reading") or spec["reading"])
                    q_row = ModuleQuiz(
                        course_id=course.id,
                        module_id=mid,
                        video_url=v_url,
                        transcript=transcript_txt,
                        content_source="lesson_transcript",
                        source_hash=compute_quiz_source_hash(v_url, transcript_txt, reading_txt, len(cleaned)),
                        question_count=len(cleaned),
                        passing_score=70,
                        status="approved",
                        generation_mode="content_analyzer",
                        questions=cleaned,
                    )
                    db.add(q_row)
                    changed = True
            else:
                # Non-seeded custom course: synthesize only if substantial lesson/transcript text exists
                from .services.quiz_service import _synthesize_questions_from_text

                transcript_txt = str(mod.get("transcript") or "").strip()
                reading_txt = str(mod.get("reading") or "").strip()
                source_txt = transcript_txt if len(transcript_txt) >= 50 else reading_txt
                src_type = "uploaded_transcript" if len(transcript_txt) >= 50 else ("lesson_material" if len(reading_txt) >= 60 else "none")
                if src_type != "none":
                    synth = _synthesize_questions_from_text(course.title, str(mod.get("title") or f"Module {mid}"), source_txt, 5)
                    ok, cleaned, _ = validate_quiz_questions(synth, min_questions=5, max_questions=10)
                    if ok:
                        db.add(
                            ModuleQuiz(
                                course_id=course.id,
                                module_id=mid,
                                video_url=v_url,
                                transcript=transcript_txt,
                                content_source=src_type,
                                source_hash=compute_quiz_source_hash(v_url, transcript_txt, reading_txt, len(cleaned)),
                                question_count=len(cleaned),
                                passing_score=70,
                                status="approved",
                                generation_mode="content_analyzer",
                                questions=cleaned,
                            )
                        )
                        changed = True
                        continue

                db.add(
                    ModuleQuiz(
                        course_id=course.id,
                        module_id=mid,
                        video_url=v_url,
                        transcript=transcript_txt,
                        content_source="none",
                        source_hash="",
                        question_count=5,
                        passing_score=70,
                        status="needs_transcript",
                        generation_mode="unavailable",
                        questions=[],
                    )
                )
                changed = True

        if mods_updated:
            course.modules = mods
            changed = True

    if changed:
        db.commit()
