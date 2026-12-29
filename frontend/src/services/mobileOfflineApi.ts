// On-device persistent engine for standalone Android APK mode (when no remote backend URL is configured)
import { User } from '../types';

const STORAGE_KEY = 'sb_standalone_db_v1';

interface StandaloneDB {
  users: Array<User & { password: string }>;
  courses: any[];
  enrollments: any[];
  projects: any[];
  submissions: any[];
  jobs: any[];
  applications: any[];
  resumes: any[];
  assessmentQuestions: any[];
  assessmentResults: any[];
  interviewQuestions: any[];
  interviewSessions: any[];
  tickets: any[];
  notifications: any[];
  swapListings?: any[];
  swapExchanges?: any[];
  creditTransactions?: any[];
  projectTeams?: any[];
  moduleQuizzes?: Record<string, any>;
  quizAttempts?: any[];
  nextId: number;
}

function createInitialDB(): StandaloneDB {
  const courseVideos: Record<number, string[]> = {
    1: ['https://www.youtube.com/watch?v=kqtD5dpn9C8', 'https://www.youtube.com/watch?v=Ej_02ICOIgs', 'https://www.youtube.com/watch?v=rfscVS0vtbw'],
    2: ['https://www.youtube.com/watch?v=bMknfKXIFA8', 'https://www.youtube.com/watch?v=30LWjhZzg50', 'https://www.youtube.com/watch?v=ft30zcMlFao'],
    3: ['https://www.youtube.com/watch?v=mU6anWqZJcc', 'https://www.youtube.com/watch?v=srvUrASNj0s', 'https://www.youtube.com/watch?v=PkZNo7MFNFg'],
    4: ['https://www.youtube.com/watch?v=7S_tz1z_5bA', 'https://www.youtube.com/watch?v=ztHopE5Wnpc', 'https://www.youtube.com/watch?v=qw--VYLpxG4'],
    5: ['https://www.youtube.com/watch?v=-MTSQjw5DrM', 'https://www.youtube.com/watch?v=0sOvCWFmrtA', 'https://www.youtube.com/watch?v=HXV3zeQKqGY'],
    6: ['https://www.youtube.com/watch?v=_ZvnD73m40o', 'https://www.youtube.com/watch?v=lG7Uxts9SXs', 'https://www.youtube.com/watch?v=7eh4d6sabA0'],
    7: ['https://www.youtube.com/watch?v=vmEHCJofslg', 'https://www.youtube.com/watch?v=r-uOLxNrNk8', 'https://www.youtube.com/watch?v=pqNCD_5r0IU'],
    8: ['https://www.youtube.com/watch?v=RGOj5yH7evk', 'https://www.youtube.com/watch?v=R8_veQiYBjI', 'https://www.youtube.com/watch?v=8hly31xKli0'],
    9: ['https://www.youtube.com/watch?v=HAnw168huqA', 'https://www.youtube.com/watch?v=PuZw3PEECIU', 'https://www.youtube.com/watch?v=dRqN4BuhCHU'],
    10: ['https://www.youtube.com/watch?v=7eh4d6sabA0', 'https://www.youtube.com/watch?v=fqMOX6JJhGo', 'https://www.youtube.com/watch?v=0sOvCWFmrtA'],
  };
  const courses = [
    { id: 1, title: 'Python Programming Foundations', category: 'Programming', level: 'Beginner', instructor: 'Prof. Anirudh Rao', duration: '8 hours', price: 0, is_free: true, description: 'Master Python syntax, functions, collections, file handling, and problem-solving patterns.', skills_taught: ['Python', 'Data Structures', 'Problem Solving'], rating: 4.8, enrolled_count: 420 },
    { id: 2, title: 'Modern React & TypeScript Bootcamp', category: 'Web Development', level: 'Intermediate', instructor: 'Kavya Menon', duration: '12 hours', price: 399, is_free: false, description: 'Build production-grade component architectures, hooks, state management, and REST API integrations.', skills_taught: ['React', 'TypeScript', 'API Integration', 'Tailwind CSS'], rating: 4.9, enrolled_count: 315 },
    { id: 3, title: 'HTML, CSS & Responsive Web Design', category: 'Web Development', level: 'Beginner', instructor: 'Rohan Kulkarni', duration: '6 hours', price: 0, is_free: true, description: 'Create accessible, mobile-first layouts using semantic HTML, Flexbox, Grid, and modern CSS.', skills_taught: ['HTML', 'CSS', 'JavaScript'], rating: 4.7, enrolled_count: 510 },
    { id: 4, title: 'SQL & Relational Database Engineering', category: 'Database Management', level: 'Beginner', instructor: 'Dr. Meera Krishnan', duration: '7 hours', price: 0, is_free: true, description: 'Design normalized schemas, write analytical queries, joins, and optimize indexes.', skills_taught: ['SQL', 'Database Design', 'Indexing'], rating: 4.8, enrolled_count: 380 },
    { id: 5, title: 'FastAPI & Scalable REST APIs', category: 'Programming', level: 'Intermediate', instructor: 'Siddharth Nair', duration: '9 hours', price: 499, is_free: false, description: 'Architect secure Python backends with Pydantic validation, JWT auth, and SQLAlchemy ORM.', skills_taught: ['FastAPI', 'Python', 'REST APIs'], rating: 4.8, enrolled_count: 240 },
    { id: 6, title: 'Applied Artificial Intelligence & Prompt Systems', category: 'Artificial Intelligence', level: 'Intermediate', instructor: 'Dr. Vivek Sharma', duration: '10 hours', price: 599, is_free: false, description: 'Integrate LLM workflows, structured outputs, and fallback engines into applications.', skills_taught: ['Python', 'AI Engineering', 'LLM APIs'], rating: 4.9, enrolled_count: 295 },
    { id: 7, title: 'Data Science with Pandas & Scikit-Learn', category: 'Data Science', level: 'Intermediate', instructor: 'Anjali Deshmukh', duration: '14 hours', price: 499, is_free: false, description: 'Clean datasets, engineer features, and train supervised ML models.', skills_taught: ['Pandas', 'Scikit-Learn', 'Statistics'], rating: 4.7, enrolled_count: 265 },
    { id: 8, title: 'Git, GitHub & Collaborative Engineering', category: 'Programming', level: 'Beginner', instructor: 'Arjun Nair', duration: '4 hours', price: 0, is_free: true, description: 'Master branching, pull requests, code reviews, and conflict resolution.', skills_taught: ['Git', 'GitHub', 'CI/CD'], rating: 4.8, enrolled_count: 480 },
    { id: 9, title: 'Technical Communication & Interview Storytelling', category: 'Communication Skills', level: 'Beginner', instructor: 'Nandini Bose', duration: '5 hours', price: 0, is_free: true, description: 'Structure behavioral STAR answers and present system design decisions clearly.', skills_taught: ['Communication', 'STAR Method'], rating: 4.8, enrolled_count: 340 },
    { id: 10, title: 'Machine Learning Systems & Deployment', category: 'Artificial Intelligence', level: 'Advanced', instructor: 'Dr. Vivek Sharma', duration: '16 hours', price: 799, is_free: false, description: 'Package trained models behind fast APIs and deploy reliable inference pipelines.', skills_taught: ['Machine Learning', 'FastAPI', 'Docker'], rating: 4.9, enrolled_count: 175 },
  ].map((c) => {
    const vids = courseVideos[c.id] || [];
    return {
      ...c,
      video_url: vids[0] || '',
      modules: [
        {
          id: 1,
          title: `Module 1: Core Concepts of ${c.title.split(' ')[0]}`,
          duration: '45 min',
          video_title: `${c.title} — Part 1`,
          video_url: vids[0] || '',
          reading: `Core architecture, key abstractions, and foundational workflow guide for ${c.title}.`,
          transcript: `[02:10] ${c.title} begins with core abstractions and predictable state/data handling. [09:40] Always validate inputs before processing. [18:15] Modular functions improve debugging and reuse.`,
        },
        {
          id: 2,
          title: 'Module 2: Practical Patterns & Architecture',
          duration: '60 min',
          video_title: `${c.title} — Part 2`,
          video_url: vids[1] || vids[0] || '',
          reading: `Applied implementation patterns, error handling, and clean engineering structure for ${c.title}.`,
          transcript: `[04:00] Separating concerns prevents tight coupling between UI and business logic. [14:30] Guard boundary inputs explicitly. [26:10] Automated checks verify expected outcomes consistently.`,
        },
        {
          id: 3,
          title: 'Module 3: Capstone Lab & Assessment',
          duration: '55 min',
          video_title: `${c.title} — Capstone Review`,
          video_url: vids[2] || vids[0] || '',
          reading: `End-to-end capstone verification, debugging practices, and production readiness for ${c.title}.`,
          transcript: `[03:30] Integration testing ensures modules collaborate smoothly. [12:20] Keep secrets out of client bundles. [22:00] Document architecture decisions and reproducible setup steps clearly.`,
        },
      ],
    };
  });

  const projects = [
    { id: 1, title: 'Personal Portfolio Website', level: 'beginner', category: 'Web Development', estimated_duration: '1 week', required_skills: ['HTML', 'CSS', 'JavaScript', 'Responsive Design'], description: 'Design and deploy a responsive personal developer portfolio showcasing bio, skills, and projects.', learning_objectives: ['Semantic HTML5 structure', 'Responsive CSS Grid/Flexbox', 'Interactive project filter'], steps: ['Design wireframe & hero layout', 'Build responsive About & Skills sections', 'Add interactive project showcase cards', 'Implement contact form validation & deploy'] },
    { id: 2, title: 'Student Attendance System', level: 'beginner', category: 'Programming', estimated_duration: '1.5 weeks', required_skills: ['Python', 'SQL', 'HTML', 'CSS'], description: 'Build an attendance tracker allowing instructors to mark daily presence and compute percentages.', learning_objectives: ['Relational data modeling', 'CRUD operations', 'Threshold alerts'], steps: ['Design student & attendance tables', 'Implement mark-attendance workflow', 'Calculate attendance percentages', 'Export summary report'] },
    { id: 3, title: 'Basic Calculator', level: 'beginner', category: 'Web Development', estimated_duration: '4 days', required_skills: ['HTML', 'CSS', 'JavaScript'], description: 'Create a keyboard-accessible calculator with clean state management and history.', learning_objectives: ['DOM event handling', 'Input sanitization', 'Keyboard accessibility'], steps: ['Build responsive keypad UI', 'Implement arithmetic logic', 'Add divide-by-zero handling', 'Add calculation history'] },
    { id: 4, title: 'To-Do Application', level: 'beginner', category: 'Web Development', estimated_duration: '1 week', required_skills: ['JavaScript', 'HTML', 'CSS', 'Local Storage'], description: 'Develop a task manager with priority tags, due dates, search filtering, and persistent storage.', learning_objectives: ['State updates & filtering', 'Persistence across refreshes', 'Accessible UI'], steps: ['Create task form', 'Add priority & toggle actions', 'Implement filter tabs', 'Persist tasks locally'] },
    { id: 5, title: 'Job Portal', level: 'intermediate', category: 'Full-Stack', estimated_duration: '3 weeks', required_skills: ['React', 'FastAPI', 'SQL', 'REST APIs'], description: 'Build a two-sided job board where employers post roles and candidates track applications.', learning_objectives: ['Role-based auth', 'Search & filter APIs', 'Status pipeline'], steps: ['Design Users, Jobs, Applications schema', 'Implement JWT auth', 'Build searchable job directory', 'Add shortlisting dashboard'] },
    { id: 6, title: 'Student Management System', level: 'intermediate', category: 'Full-Stack', estimated_duration: '2.5 weeks', required_skills: ['Python', 'SQL', 'React', 'REST APIs'], description: 'Create an academic management platform handling enrollment, grades, and analytics.', learning_objectives: ['Normalized SQL relationships', 'Form validation', 'Analytics charts'], steps: ['Model students & grades', 'Build REST endpoints', 'Create gradebook UI', 'Add export & permissions'] },
    { id: 7, title: 'E-Commerce Application', level: 'intermediate', category: 'Full-Stack', estimated_duration: '3 weeks', required_skills: ['React', 'TypeScript', 'API Integration', 'Tailwind CSS'], description: 'Develop an online storefront with product catalog, category filtering, persistent cart, and checkout.', learning_objectives: ['Cart state management', 'Filtering', 'Checkout validation'], steps: ['Build catalog grid', 'Implement persistent cart', 'Create checkout form', 'Add order confirmation'] },
    { id: 8, title: 'AI Resume Analyzer', level: 'intermediate', category: 'Artificial Intelligence', estimated_duration: '2 weeks', required_skills: ['Python', 'FastAPI', 'NLP', 'React'], description: 'Build an intelligent resume parser and scorer that detects missing keywords and ATS improvements.', learning_objectives: ['Keyword matching', 'Rubric scoring', 'Actionable UI feedback'], steps: ['Create resume parser', 'Build scoring engine', 'Integrate AI feedback', 'Display visual breakdown'] },
    { id: 9, title: 'AI Career Recommendation System', level: 'advanced', category: 'Artificial Intelligence', estimated_duration: '4 weeks', required_skills: ['Python', 'Machine Learning', 'React', 'FastAPI', 'SQL'], description: 'Architect an end-to-end career engine combining assessments, gap detection, and job matching.', learning_objectives: ['Multi-factor scoring', 'Skill gap analytics', 'Roadmap visualization'], steps: ['Design skill taxonomy', 'Implement weighted scorer', 'Build radar/bar charts', 'Add course/project recommendations'] },
    { id: 10, title: 'Smart Recruitment Platform', level: 'advanced', category: 'Full-Stack', estimated_duration: '4 weeks', required_skills: ['React', 'TypeScript', 'Python', 'FastAPI', 'Docker'], description: 'Engineer a hiring suite with candidate ranking, portfolio verification, and pipeline analytics.', learning_objectives: ['Candidate ranking', 'Secure RBAC', 'Pipeline metrics'], steps: ['Implement multi-role auth', 'Build skill-indexed search', 'Create verification workflow', 'Add funnel analytics'] },
    { id: 11, title: 'Machine Learning Prediction System', level: 'advanced', category: 'Data Science', estimated_duration: '3.5 weeks', required_skills: ['Python', 'Scikit-Learn', 'Pandas', 'FastAPI'], description: 'Train, evaluate, and serve a predictive ML model via an interactive web UI.', learning_objectives: ['Feature engineering', 'Model serialization', 'Prediction API'], steps: ['Preprocess dataset', 'Train & compare models', 'Serve via FastAPI', 'Visualize feature importance'] },
    { id: 12, title: 'Full-Stack Learning Management System', level: 'advanced', category: 'Full-Stack', estimated_duration: '4 weeks', required_skills: ['React', 'TypeScript', 'FastAPI', 'Tailwind CSS'], description: 'Create a scalable LMS supporting course authoring, quizzes, certificates, and analytics.', learning_objectives: ['Modular LMS schema', 'Quiz persistence', 'Certificate verification'], steps: ['Design LMS schema', 'Build course player', 'Implement quiz grading', 'Add completion analytics'] },
  ];

  const jobs = [
    { id: 1, employer_id: 2, company_name: 'NovaStack Labs (Demo)', title: 'Junior Web Developer', required_skills: ['HTML', 'CSS', 'JavaScript', 'React', 'API Integration'], education_requirement: "Bachelor's in CS/IT", experience_requirement: '0-1 years / Fresher', location: 'Bengaluru / Remote', employment_type: 'Full-Time', salary_range: '₹4.5 - 6.5 LPA (Demo)', description: 'Build responsive web interfaces and integrate REST APIs in an agile AI startup team.', is_active: true, is_demo: true },
    { id: 2, employer_id: 2, company_name: 'NovaStack Labs (Demo)', title: 'Junior Python & FastAPI Developer', required_skills: ['Python', 'FastAPI', 'SQL', 'REST APIs', 'Git'], education_requirement: 'B.Tech / BCA / MCA', experience_requirement: '0-1 years / Fresher', location: 'Bengaluru / Remote', employment_type: 'Full-Time', salary_range: '₹5.0 - 7.5 LPA (Demo)', description: 'Develop backend microservices, database models, and automated tests for SaaS workflows.', is_active: true, is_demo: true },
    { id: 3, employer_id: 2, company_name: 'NovaStack Labs (Demo)', title: 'AI Product Engineering Intern', required_skills: ['Python', 'AI Engineering', 'JavaScript', 'Git'], education_requirement: 'Pursuing B.Tech / MCA', experience_requirement: 'Fresher / Intern', location: 'Remote', employment_type: 'Internship', salary_range: '₹20,000 / month (Demo)', description: 'Prototype AI-assisted workflows, prompt evaluation scripts, and clean demo UIs.', is_active: true, is_demo: true },
    { id: 4, employer_id: 2, company_name: 'FinPulse Analytics (Demo)', title: 'Junior Data Analyst', required_skills: ['Python', 'SQL', 'Pandas', 'Data Visualization', 'Excel'], education_requirement: "Bachelor's in CS/Stats", experience_requirement: '0-1 years / Fresher', location: 'Mumbai / Hybrid', employment_type: 'Full-Time', salary_range: '₹4.8 - 6.8 LPA (Demo)', description: 'Analyze financial product funnels, build SQL dashboards, and surface retention insights.', is_active: true, is_demo: true },
    { id: 5, employer_id: 2, company_name: 'FinPulse Analytics (Demo)', title: 'Full-Stack TypeScript Engineer', required_skills: ['React', 'TypeScript', 'Tailwind CSS', 'SQL', 'REST APIs'], education_requirement: 'B.Tech / B.E. CS or IT', experience_requirement: '1-2 years', location: 'Mumbai / Remote', employment_type: 'Full-Time', salary_range: '₹7.0 - 10.0 LPA (Demo)', description: 'Own end-to-end dashboard features using React, TypeScript, and clean REST contracts.', is_active: true, is_demo: true },
    { id: 6, employer_id: 2, company_name: 'CloudLoom Systems (Demo)', title: 'Graduate Software Engineer', required_skills: ['Python', 'JavaScript', 'SQL', 'Data Structures', 'Git'], education_requirement: 'B.Tech / B.E.', experience_requirement: 'Fresher', location: 'Hyderabad / Hybrid', employment_type: 'Full-Time', salary_range: '₹5.5 - 7.5 LPA (Demo)', description: 'Rotational engineering program across backend APIs, frontend web apps, and data tooling.', is_active: true, is_demo: true },
    { id: 7, employer_id: 2, company_name: 'VerveHealth Tech (Demo)', title: 'Junior ML & Data Science Associate', required_skills: ['Python', 'Scikit-Learn', 'Pandas', 'SQL', 'Statistics'], education_requirement: 'B.Tech AI/DS or CS', experience_requirement: '0-1 years', location: 'Pune / Remote', employment_type: 'Full-Time', salary_range: '₹5.5 - 8.0 LPA (Demo)', description: 'Develop health risk prediction pipelines and validate model fairness metrics.', is_active: true, is_demo: true },
    { id: 8, employer_id: 2, company_name: 'PixelCraft Digital (Demo)', title: 'Frontend React Intern', required_skills: ['HTML', 'CSS', 'JavaScript', 'React', 'Tailwind CSS'], education_requirement: 'Any CS/Design Degree', experience_requirement: 'Fresher / Intern', location: 'Remote', employment_type: 'Internship', salary_range: '₹18,000 / month (Demo)', description: 'Craft responsive SaaS interfaces, micro-animations, and reusable UI components.', is_active: true, is_demo: true },
  ];

  const assessmentQuestions = [
    { id: 1, category: 'Programming', difficulty: 'beginner', question_text: 'What is the average time complexity of looking up a key in a Python dict?', options: ['O(n)', 'O(log n)', 'O(1)', 'O(n^2)'], correct_option: 2, explanation: 'Python dicts use hash tables, giving average O(1) lookup time.', skill_tag: 'Python' },
    { id: 2, category: 'Programming', difficulty: 'intermediate', question_text: 'Which principle ensures a module has one clear responsibility?', options: ['Single Responsibility Principle', 'Busy Waiting', 'Global Mutation', 'Tight Coupling'], correct_option: 0, explanation: 'SRP keeps code modular and testable.', skill_tag: 'Clean Code' },
    { id: 3, category: 'Web Development', difficulty: 'beginner', question_text: 'Which HTTP status code indicates a resource was successfully created?', options: ['200 OK', '201 Created', '400 Bad Request', '404 Not Found'], correct_option: 1, explanation: '201 Created confirms a POST created a new resource.', skill_tag: 'REST APIs' },
    { id: 4, category: 'Web Development', difficulty: 'intermediate', question_text: 'In React, which hook performs side effects such as API fetching?', options: ['useState', 'useEffect', 'useMemo', 'useRef'], correct_option: 1, explanation: 'useEffect synchronizes with external systems.', skill_tag: 'React' },
    { id: 5, category: 'Database Management', difficulty: 'beginner', question_text: 'Which SQL clause filters grouped rows after COUNT() or AVG()?', options: ['WHERE', 'HAVING', 'ORDER BY', 'DISTINCT'], correct_option: 1, explanation: 'HAVING filters aggregated groups.', skill_tag: 'SQL' },
    { id: 6, category: 'Database Management', difficulty: 'intermediate', question_text: 'What is the primary purpose of a database index?', options: ['Encrypt passwords', 'Speed up retrieval queries', 'Delete duplicates', 'Replace primary keys'], correct_option: 1, explanation: 'Indexes avoid full table scans.', skill_tag: 'SQL' },
    { id: 7, category: 'Communication', difficulty: 'beginner', question_text: 'What does STAR stand for in behavioral interviews?', options: ['Situation, Task, Action, Result', 'Skill, Team, Aim, Review', 'Start, Test, Apply, Repeat', 'System, Tool, API, Release'], correct_option: 0, explanation: 'STAR structures clear outcome-driven answers.', skill_tag: 'STAR' },
    { id: 8, category: 'Communication', difficulty: 'intermediate', question_text: 'What makes a technical project README effective for recruiters?', options: ['Only emojis', 'Problem, architecture, setup steps, and demo info', 'Compiler logs', 'Acronyms'], correct_option: 1, explanation: 'Clarity and reproducibility stand out.', skill_tag: 'Docs' },
    { id: 9, category: 'Problem Solving', difficulty: 'beginner', question_text: 'Best first step when debugging an unexpected API 500 error?', options: ['Delete database', 'Inspect backend logs and reproduce minimally', 'Hide error in UI', 'Restart repeatedly'], correct_option: 1, explanation: 'Logs + minimal reproduction isolate root cause.', skill_tag: 'Debugging' },
    { id: 10, category: 'Problem Solving', difficulty: 'intermediate', question_text: 'Finding two numbers in a sorted array summing to T in O(n)?', options: ['Nested loops', 'Two-pointer technique from both ends', 'Bubble sort', 'Random guessing'], correct_option: 1, explanation: 'Two pointers converge in O(n) time.', skill_tag: 'Algorithms' },
    { id: 11, category: 'Logical Reasoning', difficulty: 'beginner', question_text: 'Next number in sequence: 3, 6, 12, 24, 48, ?', options: ['72', '84', '96', '60'], correct_option: 2, explanation: 'Each term doubles: 48 x 2 = 96.', skill_tag: 'Patterns' },
    { id: 12, category: 'Logical Reasoning', difficulty: 'intermediate', question_text: 'If 4 developers finish a sprint in 6 days, how many days for 3 developers?', options: ['4.5 days', '8 days', '9 days', '7 days'], correct_option: 1, explanation: '24 dev-days / 3 devs = 8 days.', skill_tag: 'Quantitative' },
  ];

  const interviewQuestions = [
    { id: 1, category: 'Python', question_type: 'technical', difficulty: 'medium', question_text: 'What is the difference between a Python list and a tuple?', options: ['Lists are mutable; tuples are immutable', 'Tuples are always slower', 'Lists only store ints', 'No difference'], correct_option: 0, explanation: 'Lists can be modified; tuples are immutable.', sample_answer: 'Lists are mutable dynamic arrays; tuples are immutable sequences.' },
    { id: 2, category: 'Python', question_type: 'technical', difficulty: 'medium', question_text: 'What does a Python decorator do?', options: ['Deletes variables', 'Wraps a function to extend its behavior', 'Compiles to C', 'Formats CSS'], correct_option: 1, explanation: 'Decorators wrap callables.', sample_answer: 'A higher-order function wrapping another function for logging, auth, or timing.' },
    { id: 3, category: 'Java', question_type: 'technical', difficulty: 'medium', question_text: 'Why is String immutable in Java?', options: ['Thread safety, security, and String Pool caching', 'No heap', 'Prevent loops', 'Only for arrays'], correct_option: 0, explanation: 'Enables String interning and thread-safe sharing.', sample_answer: 'Immutability ensures security, thread safety, and String Pool reuse.' },
    { id: 4, category: 'Web Development', question_type: 'technical', difficulty: 'medium', question_text: 'What is CORS and why do browsers enforce it?', options: ['Cross-Origin Resource Sharing restricts unauthorized cross-domain reads', 'CSS tool', 'DB join', 'React hook'], correct_option: 0, explanation: 'Protects users via server opt-in headers.', sample_answer: 'CORS requires explicit Access-Control-Allow-Origin headers.' },
    { id: 5, category: 'SQL', question_type: 'technical', difficulty: 'easy', question_text: 'Difference between INNER JOIN and LEFT JOIN?', options: ['LEFT JOIN keeps all left rows even without matches', 'INNER JOIN keeps unmatched rows', 'LEFT JOIN deletes nulls', 'No difference'], correct_option: 0, explanation: 'LEFT JOIN preserves all left-table rows.', sample_answer: 'INNER returns matches only; LEFT keeps all left rows.' },
    { id: 6, category: 'Data Structures', question_type: 'technical', difficulty: 'medium', question_text: 'Worst-case time complexity of Binary Search on a sorted array?', options: ['O(n)', 'O(log n)', 'O(1)', 'O(n log n)'], correct_option: 1, explanation: 'Search interval halves each step.', sample_answer: 'O(log n) because each comparison halves the range.' },
    { id: 7, category: 'Communication Skills', question_type: 'hr', difficulty: 'easy', question_text: "How to structure 'Tell me about yourself'?", options: ['Present-Past-Future: current skills, key projects, and role fit', 'Birth history', 'Say read my resume', 'List hobbies'], correct_option: 0, explanation: 'Present-Past-Future keeps pitches concise.', sample_answer: 'Present focus, Past impact, Future alignment.' },
  ];

  const users: Array<User & { password: string }> = [
    {
      id: 1,
      email: 'student@skillbridge.ai',
      password: 'Student@123',
      full_name: 'Aarav Sharma',
      role: 'student',
      is_demo: true,
      student_profile: {
        id: 1,
        education: 'B.Tech Computer Science',
        department: 'Computer Science & Engineering',
        current_year: '3rd Year',
        technical_skills: ['Python', 'HTML', 'CSS', 'JavaScript', 'SQL', 'Git'],
        career_interests: ['Full-Stack Development', 'AI Engineering'],
        experience_level: 'Beginner',
        preferred_job_role: 'Junior Full-Stack Developer',
        preferred_location: 'Bengaluru / Remote',
        bio: 'CS undergraduate passionate about building practical AI-assisted web applications.',
        phone: '+91 98765 43210',
        github_url: 'https://github.com/demo-aarav',
        linkedin_url: 'https://linkedin.com/in/demo-aarav',
        profile_completion: 82,
        skill_level: 'Intermediate',
        career_readiness_score: 74,
      },
    },
    {
      id: 2,
      email: 'employer@skillbridge.ai',
      password: 'Employer@123',
      full_name: 'Vikramaditya Sen',
      role: 'employer',
      is_demo: true,
      employer_profile: {
        id: 2,
        company_name: 'NovaStack Labs (Demo)',
        industry: 'AI & Cloud SaaS',
        company_size: '120-250 employees',
        location: 'Bengaluru / Remote',
        website: 'https://novastack-demo.example.com',
        description: 'Demo partner company building developer productivity tools and applied AI assistants.',
        logo_color: '#0D9488',
        verified: true,
      },
    },
    {
      id: 3,
      email: 'admin@skillbridge.ai',
      password: 'Admin@123',
      full_name: 'Dr. Meera Krishnan',
      role: 'admin',
      is_demo: true,
    },
  ];

  return {
    users,
    courses,
    enrollments: [{ id: 1, user_id: 1, course_id: 1, progress_percent: 100, completed_lessons: [1, 2, 3], quiz_score: 92, completed: true, certificate_code: 'SB-DEMO-PY101-2026' }],
    projects,
    submissions: [{ id: 1, user_id: 1, project_id: 1, status: 'reviewed', progress_percent: 100, completed_steps: [0, 1, 2, 3], repo_url: 'https://github.com/demo-aarav/portfolio', live_url: '', notes: 'Built responsive layout with dark mode.', file_name: null, admin_feedback: 'Clean layout and solid responsiveness!' }],
    jobs,
    applications: [{ id: 1, job_id: 2, student_id: 1, status: 'shortlisted', match_score: 82, cover_note: 'Excited to apply Python and SQL fundamentals.', applied_at: new Date().toISOString() }],
    resumes: [],
    assessmentQuestions,
    assessmentResults: [
      {
        id: 1,
        user_id: 1,
        overall_score: 74,
        category_scores: { Programming: 80, 'Web Development': 75, 'Database Management': 70, Communication: 78, 'Problem Solving': 72, 'Logical Reasoning': 69 },
        strengths: ['Programming (80%)', 'Communication (78%)', 'Web Development (75%)'],
        weaknesses: ['Logical Reasoning (69%)', 'Database Management (70%)'],
        missing_skills: ['React', 'API Integration', 'TypeScript'],
        recommended_courses: [2, 5, 4],
        recommended_projects: [5, 7, 8],
        suggested_career_paths: ['Junior Full-Stack Developer', 'Junior Web Developer'],
        ai_summary: 'Demo AI Analysis for Aarav Sharma: 74% overall score with solid Programming and Communication fundamentals. Completing React + API integration projects will lift job match scores above 85%.',
        created_at: new Date().toISOString(),
      },
    ],
    interviewQuestions,
    interviewSessions: [{ id: 1, user_id: 1, category: 'Python', mode: 'practice', questions_answered: 2, correct_count: 2, score: 100, feedback: 'Great Python fundamentals!' }],
    tickets: [{ id: 1, user_id: 1, category: 'Course Issues', subject: 'How to view demo certificate?', description: 'Where can I find my course certificate code?', status: 'resolved', priority: 'normal', admin_reply: 'Your certificate code appears directly on the completed course card in Learning Hub.', created_at: new Date().toISOString() }],
    notifications: [{ id: 1, user_id: 1, title: 'Standalone Mobile Mode Active', message: 'SkillBridge AI is running with on-device persistent storage.', link: '/dashboard', is_read: false, created_at: new Date().toISOString() }],
    swapListings: [
      { id: 1, user_id: 1, teach_skill: 'Python', teach_level: 'Intermediate', learn_skill: 'UI Design', learn_level: 'Beginner', availability: 'Weekends', session_format: '1-on-1 Video', description: 'Python & FastAPI lessons in exchange for UI design review.', is_active: true, is_demo: true, created_at: new Date().toISOString() },
      { id: 2, user_id: 101, student_name: 'Sneha Patel', education: 'MCA', teach_skill: 'UI Design', teach_level: 'Advanced', learn_skill: 'Python', learn_level: 'Beginner', availability: 'Weekends', session_format: 'Pair Coding', description: 'Figma wireframes and Tailwind UI patterns for Python basics.', is_active: true, is_demo: true, created_at: new Date().toISOString() },
    ],
    swapExchanges: [],
    creditTransactions: [],
    projectTeams: [],
    nextId: 100,
  };
}

function loadDB(): StandaloneDB {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      parsed.swapListings = parsed.swapListings || [];
      parsed.swapExchanges = parsed.swapExchanges || [];
      parsed.creditTransactions = parsed.creditTransactions || [];
      parsed.projectTeams = parsed.projectTeams || [];
      parsed.moduleQuizzes = parsed.moduleQuizzes || {};
      parsed.quizAttempts = parsed.quizAttempts || [];
      return parsed;
    }
  } catch {
    // ignore
  }
  const initial = createInitialDB();
  localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
  return initial;
}

function saveDB(db: StandaloneDB) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
}

function parseOfflineTsSeconds(label?: string | null): number | null {
  if (!label) return null;
  const parts = label.split(':').map(Number);
  if (parts.some(Number.isNaN)) return null;
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  return null;
}

function buildOfflineQuestionsFromText(moduleTitle: string, sourceText: string, count = 5) {
  const tsMatches = [...sourceText.matchAll(/\[(\d{1,2}:\d{2}(?::\d{2})?)\]\s*([^\[\n]+)/g)];
  const segs = tsMatches.length
    ? tsMatches.map((m) => ({ ts: m[1], sec: parseOfflineTsSeconds(m[1]), txt: m[2].trim() }))
    : sourceText
        .split(/(?<=[.!?])\s+/)
        .filter((s) => s.trim().length > 20)
        .map((txt) => ({ ts: null as string | null, sec: null as number | null, txt: txt.trim() }));

  const fallbackPool = [
    'Skipping validation and coupling UI directly to unguarded runtime state',
    'Hardcoding configuration secrets inside client-facing components',
    'Disabling modular boundaries and ignoring automated error checks',
    'Overwriting state directly in place without traceability',
  ];
  const cats = ['concept', 'application', 'understanding'] as const;
  const total = Math.min(10, Math.max(5, count));
  const out = [];
  for (let i = 0; i < total && segs.length > 0; i++) {
    const seg = segs[i % segs.length];
    const correctAns = seg.txt.length > 105 ? `${seg.txt.slice(0, 102).trim()}...` : seg.txt;
    const otherSegs = segs.filter((s) => s !== seg).map((s) => (s.txt.length > 105 ? `${s.txt.slice(0, 102).trim()}...` : s.txt));
    const distractors = [...otherSegs.slice(0, 2), ...fallbackPool]
      .filter((d) => d !== correctAns)
      .slice(0, 3);
    const correctIdx = (i * 3 + 1) % 4;
    const options = [...distractors];
    options.splice(correctIdx, 0, correctAns);
    const tsNote = seg.ts ? ` (at ${seg.ts})` : '';
    out.push({
      id: `q${i + 1}`,
      question: `In '${moduleTitle}', which takeaway matches the lesson${tsNote}?`,
      options,
      correct_option: correctIdx,
      explanation: `Grounded in module lesson${tsNote}: ${seg.txt}`,
      timestamp_label: seg.ts,
      timestamp_seconds: seg.sec,
      category: cats[i % cats.length],
    });
  }
  return out;
}

function ensureOfflineModuleQuiz(db: StandaloneDB, course: any, mod: any) {
  db.moduleQuizzes = db.moduleQuizzes || {};
  const key = `${course.id}-${mod.id}`;
  if (db.moduleQuizzes[key]) return db.moduleQuizzes[key];
  const text = (mod.transcript || mod.reading || '').trim();
  const questions = text.length >= 40 ? buildOfflineQuestionsFromText(mod.title, text, 5) : [];
  const mq = {
    quiz_id: mod.id,
    video_url: mod.video_url || course.video_url || '',
    transcript: mod.transcript || '',
    status: questions.length >= 5 ? 'approved' : 'needs_transcript',
    content_source: mod.transcript ? 'lesson_transcript' : questions.length >= 5 ? 'lesson_material' : 'none',
    generation_mode: questions.length >= 5 ? 'content_analyzer' : 'unavailable',
    question_count: questions.length || 5,
    passing_score: 70,
    questions,
  };
  db.moduleQuizzes[key] = mq;
  return mq;
}

function getCurrentOfflineUser(db: StandaloneDB): (User & { password: string }) | null {
  const token = localStorage.getItem('sb_token');
  if (!token || !token.startsWith('offline:')) return null;
  const uid = Number(token.split(':')[1]);
  return db.users.find((u) => u.id === uid) || null;
}

function serializeUser(u: User & { password?: string }): User {
  const { password: _p, ...rest } = u;
  return rest;
}

function scoreJobMatch(sp: any, job: any) {
  const stuSkills = new Set((sp?.technical_skills || []).map((s: string) => s.toLowerCase()));
  const reqSkills: string[] = job.required_skills || [];
  const matching = reqSkills.filter((r) => stuSkills.has(r.toLowerCase()));
  const missing = reqSkills.filter((r) => !stuSkills.has(r.toLowerCase()));
  const skillsScore = reqSkills.length ? Math.round((matching.length / reqSkills.length) * 50) : 50;
  const eduScore = 18;
  const expScore = 13;
  const projScore = 7;
  const locScore = 5;
  const total = Math.min(100, skillsScore + eduScore + expScore + projScore + locScore);
  return {
    match_score: total,
    matching_skills: matching,
    missing_skills: missing,
    why_recommended: matching.length
      ? `You match ${matching.length}/${reqSkills.length} required skills (${matching.join(', ')}) for ${job.title}.`
      : `${job.title} aligns with your broader target track.`,
    recommended_action: missing.length ? `Build practical experience in ${missing.slice(0, 2).join(', ')}.` : 'Tailor your AI Resume and apply!',
    breakdown: { skills: skillsScore, education: eduScore, experience: expScore, projects: projScore, location: locScore },
  };
}

export async function handleOfflineRequest<T = any>(path: string, options: RequestInit = {}): Promise<T> {
  const db = loadDB();
  const method = (options.method || 'GET').toUpperCase();
  const [rawPath, queryStr] = path.split('?');
  const params = new URLSearchParams(queryStr || '');
  const body = options.body && typeof options.body === 'string' ? JSON.parse(options.body) : {};
  const currentUser = getCurrentOfflineUser(db);

  // AUTH
  if (rawPath === '/auth/register' && method === 'POST') {
    const email = (body.email || '').trim().toLowerCase();
    if (!email || !body.password || body.password.length < 6) {
      throw new Error('Please provide a valid email and a password of at least 6 characters.');
    }
    if (db.users.some((u) => u.email === email)) {
      throw new Error('An account with this email already exists.');
    }
    const id = ++db.nextId;
    const role = body.role === 'employer' ? 'employer' : 'student';
    const newUser: User & { password: string } = {
      id,
      email,
      password: body.password,
      full_name: (body.full_name || 'SkillBridge User').trim(),
      role,
      is_demo: false,
      created_at: new Date().toISOString(),
      ...(role === 'student'
        ? {
            student_profile: {
              id,
              education: body.education || 'B.Tech Computer Science',
              department: 'Computer Science & Engineering',
              current_year: '3rd Year',
              technical_skills: ['Python', 'HTML', 'CSS'],
              career_interests: ['Software Development'],
              experience_level: 'Beginner',
              preferred_job_role: body.preferred_job_role || 'Junior Full-Stack Developer',
              preferred_location: 'Remote',
              bio: '',
              phone: '',
              github_url: '',
              linkedin_url: '',
              profile_completion: 60,
              skill_level: 'Developing',
              career_readiness_score: 55,
            },
          }
        : {
            employer_profile: {
              id,
              company_name: body.company_name || `${body.full_name}'s Company`,
              industry: 'Technology',
              company_size: '10-50 employees',
              location: 'Remote',
              website: '',
              description: '',
              logo_color: '#0D9488',
              verified: true,
            },
          }),
    };
    db.users.push(newUser);
    db.notifications.unshift({
      id: ++db.nextId,
      user_id: id,
      title: 'Welcome to SkillBridge AI!',
      message: 'Complete your AI Skill Assessment to unlock tailored recommendations.',
      link: '/assessment',
      is_read: false,
      created_at: new Date().toISOString(),
    });
    saveDB(db);
    return { access_token: `offline:${id}`, token_type: 'bearer', user: serializeUser(newUser) } as T;
  }

  if (rawPath === '/auth/login' && method === 'POST') {
    const email = (body.email || '').trim().toLowerCase();
    const user = db.users.find((u) => u.email === email && u.password === body.password);
    if (!user) throw new Error('Invalid email or password.');
    return { access_token: `offline:${user.id}`, token_type: 'bearer', user: serializeUser(user) } as T;
  }

  if (rawPath === '/auth/me') {
    if (!currentUser) throw new Error('Not authenticated.');
    return serializeUser(currentUser) as T;
  }

  if (rawPath === '/auth/profile' && method === 'PUT') {
    if (!currentUser?.student_profile) throw new Error('Only students can update a student profile.');
    if (body.full_name) currentUser.full_name = body.full_name;
    Object.assign(currentUser.student_profile, body);
    currentUser.student_profile.profile_completion = 90;
    saveDB(db);
    return serializeUser(currentUser) as T;
  }

  if (rawPath === '/auth/notifications') {
    if (!currentUser) return [] as T;
    return db.notifications.filter((n) => n.user_id === currentUser.id) as T;
  }

  if (rawPath.startsWith('/auth/notifications/') && rawPath.endsWith('/read')) {
    const nid = Number(rawPath.split('/')[3]);
    const n = db.notifications.find((x) => x.id === nid);
    if (n) n.is_read = true;
    saveDB(db);
    return { ok: true } as T;
  }

  // STUDENT DASHBOARD
  if (rawPath === '/student/dashboard') {
    if (!currentUser) throw new Error('Not authenticated.');
    const sp = currentUser.student_profile || db.users[0].student_profile!;
    const enrs = db.enrollments.filter((e) => e.user_id === currentUser.id);
    const subs = db.submissions.filter((s) => s.user_id === currentUser.id);
    const apps = db.applications.filter((a) => a.student_id === currentUser.id);
    const latest = db.assessmentResults.filter((r) => r.user_id === currentUser.id).slice(-1)[0] || null;
    const matchedJobs = db.jobs
      .filter((j) => j.is_active)
      .map((j) => ({ ...j, ...scoreJobMatch(sp, j) }))
      .sort((a, b) => b.match_score - a.match_score);

    return {
      welcome_name: currentUser.full_name,
      profile_completion: sp.profile_completion,
      skill_level: sp.skill_level,
      career_readiness_score: sp.career_readiness_score,
      learning_progress: enrs.length ? Math.round(enrs.reduce((acc, e) => acc + e.progress_percent, 0) / enrs.length) : 0,
      courses_enrolled: enrs.length,
      courses_completed: enrs.filter((e) => e.completed).length,
      projects_completed: subs.filter((s) => s.status === 'submitted' || s.status === 'reviewed').length,
      projects_in_progress: subs.filter((s) => s.status === 'in_progress').length,
      jobs_applied: apps.filter((a) => a.status !== 'saved').length,
      latest_assessment: latest,
      recommended_courses: db.courses.slice(0, 3),
      recommended_projects: db.projects.slice(0, 3),
      top_job_matches: matchedJobs.slice(0, 3),
      upcoming_tasks: [
        { title: latest ? 'Review your Skill Assessment roadmap' : 'Take your first AI Skill Assessment', link: '/assessment', priority: 'High' },
        { title: 'Build a Practical Project in your portfolio', link: '/projects', priority: 'Medium' },
        { title: 'Practice a Mock Interview session', link: '/interview', priority: 'Normal' },
      ],
      ai_mode: 'demo_intelligence',
    } as T;
  }

  // ASSESSMENT
  if (rawPath === '/student/assessment/start' && method === 'POST') {
    if (!currentUser) throw new Error('Not authenticated.');
    const aid = ++db.nextId;
    if (currentUser.student_profile) {
      currentUser.student_profile.technical_skills = body.technical_skills || currentUser.student_profile.technical_skills;
      currentUser.student_profile.preferred_job_role = body.preferred_job_role || currentUser.student_profile.preferred_job_role;
    }
    saveDB(db);
    return { assessment_id: aid, questions: db.assessmentQuestions } as T;
  }

  if (rawPath === '/student/assessment/submit' && method === 'POST') {
    if (!currentUser) throw new Error('Not authenticated.');
    const answers = body.answers || [];
    const catTot: Record<string, number> = {};
    const catCorr: Record<string, number> = {};
    const review = answers.map((a: any) => {
      const q = db.assessmentQuestions.find((x) => x.id === a.question_id);
      if (!q) return null;
      catTot[q.category] = (catTot[q.category] || 0) + 1;
      const ok = a.selected_option === q.correct_option;
      if (ok) catCorr[q.category] = (catCorr[q.category] || 0) + 1;
      return { question_id: q.id, category: q.category, question_text: q.question_text, selected_option: a.selected_option, correct_option: q.correct_option, is_correct: ok, explanation: q.explanation };
    }).filter(Boolean);

    const category_scores: Record<string, number> = {};
    ['Programming', 'Web Development', 'Database Management', 'Communication', 'Problem Solving', 'Logical Reasoning'].forEach((cat) => {
      category_scores[cat] = catTot[cat] ? Math.round(((catCorr[cat] || 0) / catTot[cat]) * 100) : 70;
    });
    const overall_score = Math.round(Object.values(category_scores).reduce((a, b) => a + b, 0) / 6);
    const res = {
      id: ++db.nextId,
      result_id: db.nextId,
      user_id: currentUser.id,
      overall_score,
      category_scores,
      strengths: Object.entries(category_scores).filter(([, v]) => v >= 70).map(([k, v]) => `${k} (${v}%)`),
      weaknesses: Object.entries(category_scores).filter(([, v]) => v < 70).map(([k, v]) => `${k} (${v}%)`),
      missing_skills: ['React', 'TypeScript', 'Docker'],
      recommended_courses: db.courses.slice(0, 3),
      recommended_projects: db.projects.slice(0, 3),
      suggested_career_paths: [currentUser.student_profile?.preferred_job_role || 'Junior Full-Stack Developer', 'Junior Web Developer'],
      ai_summary: `On-device AI Analysis for ${currentUser.full_name}: Overall score ${overall_score}%. Keep reinforcing practical projects and core algorithms.`,
      review,
      created_at: new Date().toISOString(),
    };
    db.assessmentResults.push({ ...res, recommended_courses: [1, 2, 4], recommended_projects: [1, 5, 7] });
    if (currentUser.student_profile) currentUser.student_profile.career_readiness_score = overall_score;
    saveDB(db);
    return res as T;
  }

  if (rawPath === '/student/assessment/history') {
    if (!currentUser) return [] as T;
    return db.assessmentResults
      .filter((r) => r.user_id === currentUser.id)
      .slice()
      .reverse()
      .map((r) => ({
        ...r,
        recommended_courses: db.courses.slice(0, 3),
        recommended_projects: db.projects.slice(0, 3),
      })) as T;
  }

  // PROJECTS
  if (rawPath === '/student/projects') {
    if (!currentUser) return [] as T;
    return db.projects.map((p, idx) => ({
      ...p,
      is_recommended: idx < 4,
      submission: db.submissions.find((s) => s.user_id === currentUser.id && s.project_id === p.id) || null,
    })) as T;
  }

  if (rawPath.startsWith('/student/projects/') && rawPath.endsWith('/start')) {
    if (!currentUser) throw new Error('Not authenticated.');
    const pid = Number(rawPath.split('/')[3]);
    let sub = db.submissions.find((s) => s.user_id === currentUser.id && s.project_id === pid);
    if (!sub) {
      sub = { id: ++db.nextId, user_id: currentUser.id, project_id: pid, status: 'in_progress', progress_percent: 0, completed_steps: [], repo_url: '', live_url: '', notes: '', file_name: null, admin_feedback: null };
      db.submissions.push(sub);
      saveDB(db);
    }
    return sub as T;
  }

  if (rawPath.startsWith('/student/projects/') && rawPath.endsWith('/progress')) {
    if (!currentUser) throw new Error('Not authenticated.');
    const pid = Number(rawPath.split('/')[3]);
    const proj = db.projects.find((p) => p.id === pid);
    let sub = db.submissions.find((s) => s.user_id === currentUser.id && s.project_id === pid);
    if (!sub) {
      sub = { id: ++db.nextId, user_id: currentUser.id, project_id: pid, status: 'in_progress', progress_percent: 0, completed_steps: [] };
      db.submissions.push(sub);
    }
    const stepsLen = Math.max(proj?.steps?.length || 4, 1);
    sub.completed_steps = body.completed_steps || [];
    sub.progress_percent = body.submit ? 100 : Math.round((sub.completed_steps.length / stepsLen) * 100);
    sub.repo_url = body.repo_url || '';
    sub.live_url = body.live_url || '';
    sub.notes = body.notes || '';
    if (body.submit) {
      sub.status = 'submitted';
      sub.submitted_at = new Date().toISOString();
    }
    saveDB(db);
    return sub as T;
  }

  if (rawPath.startsWith('/student/projects/') && rawPath.endsWith('/upload')) {
    if (!currentUser) throw new Error('Not authenticated.');
    const pid = Number(rawPath.split('/')[3]);
    let sub = db.submissions.find((s) => s.user_id === currentUser.id && s.project_id === pid);
    if (!sub) {
      sub = { id: ++db.nextId, user_id: currentUser.id, project_id: pid, status: 'in_progress', progress_percent: 0, completed_steps: [] };
      db.submissions.push(sub);
    }
    sub.file_name = 'project-deliverable.zip';
    saveDB(db);
    return { file_name: sub.file_name, file_path: '/local/project-deliverable.zip' } as T;
  }

  // JOBS
  if (rawPath === '/student/jobs') {
    if (!currentUser) return [] as T;
    const sp = currentUser.student_profile;
    const q = (params.get('search') || '').toLowerCase();
    const empType = params.get('employment_type') || 'all';
    return db.jobs
      .filter((j) => j.is_active)
      .filter((j) => (empType === 'all' ? true : j.employment_type === empType))
      .filter((j) => (!q ? true : `${j.title} ${j.company_name} ${j.required_skills.join(' ')}`.toLowerCase().includes(q)))
      .map((j) => ({
        ...j,
        ...scoreJobMatch(sp, j),
        application: db.applications.find((a) => a.student_id === currentUser.id && a.job_id === j.id) || null,
      }))
      .sort((a, b) => b.match_score - a.match_score) as T;
  }

  if (rawPath.startsWith('/student/jobs/') && rawPath.endsWith('/apply')) {
    if (!currentUser) throw new Error('Not authenticated.');
    const jid = Number(rawPath.split('/')[3]);
    const job = db.jobs.find((j) => j.id === jid);
    const match = scoreJobMatch(currentUser.student_profile, job);
    let app = db.applications.find((a) => a.student_id === currentUser.id && a.job_id === jid);
    if (app) {
      app.status = body.action || 'applied';
      app.cover_note = body.cover_note || '';
    } else {
      app = { id: ++db.nextId, job_id: jid, student_id: currentUser.id, status: body.action || 'applied', match_score: match.match_score, cover_note: body.cover_note || '', applied_at: new Date().toISOString() };
      db.applications.push(app);
    }
    saveDB(db);
    return app as T;
  }

  if (rawPath === '/student/applications') {
    if (!currentUser) return [] as T;
    return db.applications
      .filter((a) => a.student_id === currentUser.id)
      .map((a) => {
        const j = db.jobs.find((x) => x.id === a.job_id);
        return { ...a, job_title: j?.title || 'Role', company_name: j?.company_name || 'Company', location: j?.location || '' };
      }) as T;
  }

  // RESUMES
  if (rawPath === '/student/resumes' && method === 'GET') {
    if (!currentUser) return [] as T;
    let list = db.resumes.filter((r) => r.user_id === currentUser.id);
    if (!list.length) {
      const sp = currentUser.student_profile;
      const defaultRes = {
        id: ++db.nextId,
        user_id: currentUser.id,
        title: `${currentUser.full_name} — Resume`,
        template: 'modern',
        personal_info: { full_name: currentUser.full_name, email: currentUser.email, phone: sp?.phone || '', location: sp?.preferred_location || 'India', headline: sp?.preferred_job_role || 'Software Developer', github: sp?.github_url || '', linkedin: sp?.linkedin_url || '' },
        education: [{ degree: sp?.education || 'B.Tech CS', institution: 'University', year: '2026', score: '' }],
        skills: sp?.technical_skills || ['Python', 'HTML', 'CSS'],
        projects: [{ title: 'Personal Portfolio Website', tech: 'HTML, CSS, JS', description: 'Built responsive developer portfolio.' }],
        certifications: [],
        experience: [],
        achievements: [],
        ai_summary: `Motivated ${sp?.preferred_job_role || 'Software Developer'} skilled in ${(sp?.technical_skills || ['Python']).join(', ')}.`,
        quality_score: 76,
        analysis: { missing_sections: [], suggestions: ['Add more completed projects to raise ATS score.'], suggested_keywords: ['REST APIs', 'Git', 'SQL'], ats_readiness: 'Moderate' },
      };
      db.resumes.push(defaultRes);
      saveDB(db);
      list = [defaultRes];
    }
    return list as T;
  }

  if (rawPath === '/student/resumes' && method === 'POST') {
    if (!currentUser) throw new Error('Not authenticated.');
    const existing = db.resumes.find((r) => r.id === body.id && r.user_id === currentUser.id);
    const updated = {
      ...(existing || { id: ++db.nextId, user_id: currentUser.id }),
      ...body,
      ai_summary: body.ai_summary || `Motivated ${body.personal_info?.headline || 'Developer'} skilled in ${(body.skills || []).slice(0, 5).join(', ')}.`,
      quality_score: Math.min(96, 65 + (body.skills?.length || 0) * 2 + (body.projects?.length || 0) * 6),
      analysis: { missing_sections: [], suggestions: ['Strong ATS coverage! Keep bullet points outcome-driven.'], suggested_keywords: ['Unit Testing', 'TypeScript'], ats_readiness: 'Strong' },
    };
    if (!existing) db.resumes.push(updated);
    else Object.assign(existing, updated);
    saveDB(db);
    return updated as T;
  }

  // INTERVIEW
  if (rawPath === '/student/interview/questions') {
    const cat = params.get('category') || 'all';
    const qtype = params.get('question_type') || 'all';
    return db.interviewQuestions
      .filter((q) => (cat === 'all' ? true : q.category === cat))
      .filter((q) => (qtype === 'all' ? true : q.question_type === qtype)) as T;
  }

  if (rawPath === '/student/interview/submit' && method === 'POST') {
    if (!currentUser) throw new Error('Not authenticated.');
    const ans = body.answers || [];
    let correct = 0;
    const details = ans.map((a: any) => {
      const q = db.interviewQuestions.find((x) => x.id === a.question_id);
      const ok = q && a.selected_option === q.correct_option;
      if (ok) correct++;
      return { question_id: a.question_id, question_text: q?.question_text, is_correct: ok, explanation: q?.explanation, sample_answer: q?.sample_answer };
    });
    const score = ans.length ? Math.round((correct / ans.length) * 100) : 0;
    const sess = { id: ++db.nextId, user_id: currentUser.id, category: body.category, mode: body.mode, questions_answered: ans.length, correct_count: correct, score, feedback: `Scored ${score}% in ${body.category}.`, details, created_at: new Date().toISOString() };
    db.interviewSessions.unshift(sess);
    saveDB(db);
    return sess as T;
  }

  if (rawPath === '/student/interview/history') {
    if (!currentUser) return [] as T;
    return db.interviewSessions.filter((s) => s.user_id === currentUser.id) as T;
  }

  // COURSES
  if (rawPath === '/student/courses') {
    if (!currentUser) return [] as T;
    const cat = params.get('category') || 'all';
    const pf = params.get('price_filter') || 'all';
    db.moduleQuizzes = db.moduleQuizzes || {};
    db.quizAttempts = db.quizAttempts || [];
    return db.courses
      .filter((c) => (cat === 'all' ? true : c.category === cat))
      .filter((c) => (pf === 'free' ? c.is_free : pf === 'paid' ? !c.is_free : true))
      .map((c) => ({
        ...c,
        modules: (c.modules || []).map((m: any) => {
          const key = `${c.id}-${m.id}`;
          const mq = db.moduleQuizzes![key] || ensureOfflineModuleQuiz(db, c, m);
          const atts = db.quizAttempts!.filter((a) => a.user_id === currentUser.id && a.course_id === c.id && a.module_id === m.id);
          const copy = { ...m };
          delete copy.quiz;
          copy.quiz_summary = {
            question_count: mq.status === 'needs_transcript' ? 0 : (mq.questions || []).length,
            passing_score: mq.passing_score || 70,
            status: mq.status,
            content_source: mq.content_source,
            passed: atts.some((a: any) => a.passed),
            best_score: atts.length ? Math.max(...atts.map((a: any) => a.score_percent)) : null,
            attempts_count: atts.length,
          };
          return copy;
        }),
        enrollment: db.enrollments.find((e) => e.user_id === currentUser.id && e.course_id === c.id) || null,
      })) as T;
  }

  if (rawPath.startsWith('/student/courses/') && rawPath.endsWith('/quiz') && method === 'GET') {
    if (!currentUser) throw new Error('Not authenticated.');
    const parts = rawPath.split('/');
    const cid = Number(parts[3]);
    const mid = Number(parts[5]);
    const course = db.courses.find((c) => c.id === cid);
    const mod = (course?.modules || []).find((m: any) => Number(m.id) === mid);
    if (!course || !mod) throw new Error('Module not found.');
    db.moduleQuizzes = db.moduleQuizzes || {};
    db.quizAttempts = db.quizAttempts || [];
    const key = `${cid}-${mid}`;
    const mq = db.moduleQuizzes[key] || ensureOfflineModuleQuiz(db, course, mod);
    saveDB(db);
    const atts = db.quizAttempts
      .filter((a) => a.user_id === currentUser.id && a.course_id === cid && a.module_id === mid)
      .sort((a, b) => b.attempt_number - a.attempt_number);
    const enr = db.enrollments.find((e) => e.user_id === currentUser.id && e.course_id === cid);
    const available = mq.status !== 'needs_transcript' && (mq.questions || []).length > 0;
    return {
      quiz_id: mid,
      course_id: cid,
      module_id: mid,
      module_title: mod.title,
      video_url: mq.video_url || mod.video_url || course.video_url || '',
      passing_score: mq.passing_score || 70,
      question_count: available ? mq.questions.length : 0,
      status: mq.status,
      content_source: mq.content_source,
      generation_mode: mq.generation_mode,
      has_transcript: Boolean((mq.transcript || '').trim()),
      questions: available
        ? mq.questions.map((q: any) => ({
            id: q.id,
            question: q.question,
            options: q.options,
            timestamp_label: q.timestamp_label,
            timestamp_seconds: q.timestamp_seconds,
            category: q.category,
          }))
        : [],
      unavailable_reason: available ? null : 'No transcript or quiz questions available yet for this module.',
      passed: atts.some((a) => a.passed),
      best_score: atts.length ? Math.max(...atts.map((a) => a.score_percent)) : null,
      attempts_count: atts.length,
      attempts: atts,
      latest_attempt: atts[0] || null,
      module_completed: Boolean(enr?.completed_lessons?.includes(mid)),
    } as T;
  }

  if (rawPath.startsWith('/student/courses/') && rawPath.endsWith('/quiz/submit') && method === 'POST') {
    if (!currentUser) throw new Error('Not authenticated.');
    const parts = rawPath.split('/');
    const cid = Number(parts[3]);
    const mid = Number(parts[5]);
    const course = db.courses.find((c) => c.id === cid);
    const mod = (course?.modules || []).find((m: any) => Number(m.id) === mid);
    if (!course || !mod) throw new Error('Module not found.');
    db.moduleQuizzes = db.moduleQuizzes || {};
    db.quizAttempts = db.quizAttempts || [];
    const mq = db.moduleQuizzes[`${cid}-${mid}`] || ensureOfflineModuleQuiz(db, course, mod);
    const answers = body.answers || {};
    let correctCount = 0;
    const details = (mq.questions || []).map((q: any) => {
      const sel = Number(answers[q.id]);
      const ok = sel === Number(q.correct_option);
      if (ok) correctCount++;
      return {
        question_id: q.id,
        question: q.question,
        options: q.options,
        selected_option: sel,
        correct_option: q.correct_option,
        is_correct: ok,
        explanation: q.explanation,
        timestamp_label: q.timestamp_label,
        timestamp_seconds: q.timestamp_seconds,
        category: q.category,
      };
    });
    const total = details.length || 1;
    const scorePct = Math.round((correctCount / total) * 100);
    const passThreshold = mq.passing_score || 70;
    const passed = scorePct >= passThreshold;
    const prev = db.quizAttempts.filter((a) => a.user_id === currentUser.id && a.course_id === cid && a.module_id === mid);
    const attempt = {
      id: ++db.nextId,
      user_id: currentUser.id,
      course_id: cid,
      module_id: mid,
      attempt_number: prev.length + 1,
      correct_count: correctCount,
      total_questions: details.length,
      score_percent: scorePct,
      passing_score: passThreshold,
      passed,
      results_detail: details,
      created_at: new Date().toISOString(),
    };
    db.quizAttempts.unshift(attempt);

    let enr = db.enrollments.find((e) => e.user_id === currentUser.id && e.course_id === cid);
    if (!enr) {
      enr = { id: ++db.nextId, user_id: currentUser.id, course_id: cid, progress_percent: 0, completed_lessons: [], video_progress: {}, completed: false, certificate_code: null };
      db.enrollments.push(enr);
    }
    if (passed && !enr.completed_lessons.includes(mid)) enr.completed_lessons.push(mid);
    enr.progress_percent = Math.min(100, Math.round((enr.completed_lessons.length / Math.max(course.modules?.length || 3, 1)) * 100));
    enr.quiz_score = Math.max(Number(enr.quiz_score || 0), scorePct);
    if (passed && enr.progress_percent >= 100 && !enr.completed) {
      enr.completed = true;
      enr.certificate_code = enr.certificate_code || `SB-MOBILE-${currentUser.id}C${cid}`;
    }
    saveDB(db);
    const allAtts = [attempt, ...prev];
    return {
      attempt,
      best_score: Math.max(...allAtts.map((a) => a.score_percent)),
      passed_ever: allAtts.some((a) => a.passed),
      attempts_count: allAtts.length,
      module_completed: enr.completed_lessons.includes(mid),
      enrollment: enr,
    } as T;
  }

  if (rawPath.startsWith('/student/courses/') && rawPath.endsWith('/enroll')) {
    if (!currentUser) throw new Error('Not authenticated.');
    const cid = Number(rawPath.split('/')[3]);
    let enr = db.enrollments.find((e) => e.user_id === currentUser.id && e.course_id === cid);
    if (!enr) {
      enr = { id: ++db.nextId, user_id: currentUser.id, course_id: cid, progress_percent: 0, completed_lessons: [], completed: false, certificate_code: null };
      db.enrollments.push(enr);
      saveDB(db);
    }
    return enr as T;
  }

  if (rawPath.startsWith('/student/courses/') && rawPath.endsWith('/video-progress')) {
    if (!currentUser) throw new Error('Not authenticated.');
    const parts = rawPath.split('/');
    const cid = Number(parts[3]);
    const lid = Number(parts[5]);
    let enr = db.enrollments.find((e) => e.user_id === currentUser.id && e.course_id === cid);
    if (!enr) {
      enr = { id: ++db.nextId, user_id: currentUser.id, course_id: cid, progress_percent: 0, completed_lessons: [], video_progress: {}, completed: false, certificate_code: null };
      db.enrollments.push(enr);
    }
    enr.video_progress = enr.video_progress || {};
    const dur = Math.max(Number(body.duration_seconds || 0), 0);
    const watched = dur > 0 ? Math.min(Number(body.watched_seconds || 0), dur) : Number(body.watched_seconds || 0);
    const pct = dur > 0 ? Math.min(100, Math.round((watched / dur) * 100)) : 0;
    const prev = enr.video_progress[String(lid)] || {};
    const maxPct = Math.max(prev.percent || 0, pct);
    enr.video_progress[String(lid)] = {
      watched_seconds: Math.round(watched * 10) / 10,
      duration_seconds: Math.round(dur * 10) / 10,
      percent: maxPct,
      completed: Boolean(prev.completed) || maxPct >= 90,
      updated_at: new Date().toISOString(),
    };
    saveDB(db);
    return { lesson_id: lid, video_progress: enr.video_progress } as T;
  }

  if (rawPath.startsWith('/student/courses/') && rawPath.includes('/lesson/')) {
    if (!currentUser) throw new Error('Not authenticated.');
    const parts = rawPath.split('/');
    const cid = Number(parts[3]);
    const lid = Number(parts[5]);
    let enr = db.enrollments.find((e) => e.user_id === currentUser.id && e.course_id === cid);
    if (!enr) {
      enr = { id: ++db.nextId, user_id: currentUser.id, course_id: cid, progress_percent: 0, completed_lessons: [], completed: false, certificate_code: null };
      db.enrollments.push(enr);
    }
    if (!enr.completed_lessons.includes(lid)) enr.completed_lessons.push(lid);
    enr.progress_percent = Math.min(100, Math.round((enr.completed_lessons.length / 3) * 100));
    if (enr.progress_percent >= 100) {
      enr.completed = true;
      enr.certificate_code = enr.certificate_code || `SB-MOBILE-${currentUser.id}C${cid}`;
    }
    saveDB(db);
    return enr as T;
  }

  // EMPLOYER
  if (rawPath === '/employer/dashboard') {
    const ep = currentUser?.employer_profile || db.users[1].employer_profile!;
    const myJobs = db.jobs.filter((j) => j.employer_id === ep.id || currentUser?.role === 'admin');
    const apps = db.applications.filter((a) => myJobs.some((j) => j.id === a.job_id) && a.status !== 'saved');
    return {
      company: ep,
      stats: { total_jobs: myJobs.length, active_jobs: myJobs.filter((j) => j.is_active).length, total_applications: apps.length, shortlisted: apps.filter((a) => ['shortlisted', 'interview', 'offered'].includes(a.status)).length },
      jobs: myJobs.map((j) => ({ ...j, applicant_count: apps.filter((a) => a.job_id === j.id).length })),
    } as T;
  }

  if (rawPath === '/employer/company' && method === 'PUT') {
    if (currentUser?.employer_profile) Object.assign(currentUser.employer_profile, body);
    saveDB(db);
    return (currentUser?.employer_profile || {}) as T;
  }

  if (rawPath === '/employer/jobs' && method === 'POST') {
    const ep = currentUser?.employer_profile || db.users[1].employer_profile!;
    const newJob = { id: ++db.nextId, employer_id: ep.id, company_name: ep.company_name, ...body, is_active: true, is_demo: false };
    db.jobs.unshift(newJob);
    saveDB(db);
    return newJob as T;
  }

  if (rawPath.startsWith('/employer/jobs/') && rawPath.endsWith('/toggle')) {
    const jid = Number(rawPath.split('/')[3]);
    const job = db.jobs.find((j) => j.id === jid);
    if (job) job.is_active = !job.is_active;
    saveDB(db);
    return (job || {}) as T;
  }

  if (rawPath === '/employer/candidates') {
    const skill = (params.get('skill') || '').toLowerCase();
    return db.users
      .filter((u) => u.role === 'student' && u.student_profile)
      .filter((u) => (!skill ? true : (u.student_profile!.technical_skills || []).some((s) => s.toLowerCase().includes(skill))))
      .map((u) => ({
        student_id: u.id,
        full_name: u.full_name,
        ...u.student_profile,
        portfolio: db.submissions.filter((s) => s.user_id === u.id).map((s) => ({ project_title: db.projects.find((p) => p.id === s.project_id)?.title || 'Project', progress_percent: s.progress_percent, repo_url: s.repo_url })),
      })) as T;
  }

  if (rawPath === '/employer/applications') {
    return db.applications
      .filter((a) => a.status !== 'saved')
      .map((a) => {
        const stu = db.users.find((u) => u.id === a.student_id);
        const job = db.jobs.find((j) => j.id === a.job_id);
        return { ...a, job_title: job?.title || '', student_name: stu?.full_name || 'Candidate', education: stu?.student_profile?.education || '' };
      }) as T;
  }

  if (rawPath.startsWith('/employer/applications/') && rawPath.endsWith('/status')) {
    const aid = Number(rawPath.split('/')[3]);
    const app = db.applications.find((a) => a.id === aid);
    if (app) app.status = body.status;
    saveDB(db);
    return (app || {}) as T;
  }

  // ADMIN
  if (rawPath === '/admin/overview') {
    const students = db.users.filter((u) => u.role === 'student');
    return {
      metrics: {
        total_students: students.length,
        active_learners: new Set(db.enrollments.map((e) => e.user_id)).size,
        course_completions: db.enrollments.filter((e) => e.completed).length,
        project_completions: db.submissions.filter((s) => s.status !== 'in_progress').length,
        job_applications: db.applications.filter((a) => a.status !== 'saved').length,
        total_employers: db.users.filter((u) => u.role === 'employer').length,
      },
      charts: {
        activity_funnel: [
          { stage: 'Students', count: students.length },
          { stage: 'Assessed', count: db.assessmentResults.length },
          { stage: 'Learners', count: db.enrollments.length },
          { stage: 'Projects', count: db.submissions.length },
          { stage: 'Applied', count: db.applications.length },
        ],
        monthly_demo_trend: [
          { month: 'Oct', students: 1, completions: 1, applications: 1 },
          { month: 'Nov', students: 2, completions: 1, applications: 1 },
          { month: 'Dec', students: students.length, completions: db.enrollments.filter((e) => e.completed).length, applications: db.applications.length },
        ],
      },
    } as T;
  }

  if (rawPath === '/admin/students') {
    return db.users.filter((u) => u.role === 'student').map((u) => ({ id: u.id, full_name: u.full_name, email: u.email, is_demo: u.is_demo, education: u.student_profile?.education, readiness: u.student_profile?.career_readiness_score || 50, skills: u.student_profile?.technical_skills || [] })) as T;
  }
  if (rawPath === '/admin/employers') {
    return db.users.filter((u) => u.role === 'employer' && u.employer_profile).map((u) => ({ ...u.employer_profile, job_count: db.jobs.length })) as T;
  }
  if (rawPath === '/admin/submissions') {
    return db.submissions.map((s) => ({ ...s, student_name: db.users.find((u) => u.id === s.user_id)?.full_name || 'Student', project_title: db.projects.find((p) => p.id === s.project_id)?.title || 'Project' })) as T;
  }
  if (rawPath === '/admin/jobs') return db.jobs.map((j) => ({ ...j, applications: db.applications.filter((a) => a.job_id === j.id).length })) as T;
  if (rawPath === '/admin/tickets') return db.tickets.map((t) => ({ ...t, user_name: db.users.find((u) => u.id === t.user_id)?.full_name || 'User', user_email: db.users.find((u) => u.id === t.user_id)?.email || '' })) as T;
  if (rawPath.startsWith('/admin/employers/') && rawPath.endsWith('/verify')) {
    const eid = Number(rawPath.split('/')[3]);
    const emp = db.users.find((u) => u.employer_profile?.id === eid)?.employer_profile;
    if (emp) emp.verified = !emp.verified;
    saveDB(db);
    return { id: eid, verified: emp?.verified ?? true } as T;
  }
  if (rawPath.startsWith('/admin/submissions/') && rawPath.endsWith('/review')) {
    const sid = Number(rawPath.split('/')[3]);
    const sub = db.submissions.find((s) => s.id === sid);
    if (sub) {
      sub.admin_feedback = body.feedback;
      sub.status = body.status || 'reviewed';
    }
    saveDB(db);
    return (sub || {}) as T;
  }
  if (rawPath.startsWith('/admin/jobs/') && rawPath.endsWith('/toggle')) {
    const jid = Number(rawPath.split('/')[3]);
    const job = db.jobs.find((j) => j.id === jid);
    if (job) job.is_active = !job.is_active;
    saveDB(db);
    return (job || {}) as T;
  }
  if (rawPath.startsWith('/admin/tickets/') && method === 'PATCH') {
    const tid = Number(rawPath.split('/')[3]);
    const t = db.tickets.find((x) => x.id === tid);
    if (t) {
      t.status = body.status;
      if (body.admin_reply) t.admin_reply = body.admin_reply;
    }
    saveDB(db);
    return (t || {}) as T;
  }
  if (rawPath === '/admin/courses' && method === 'GET') {
    db.moduleQuizzes = db.moduleQuizzes || {};
    return db.courses.map((c) => ({
      ...c,
      module_quizzes: Object.fromEntries(
        (c.modules || []).map((m: any) => {
          const mq = db.moduleQuizzes![`${c.id}-${m.id}`] || ensureOfflineModuleQuiz(db, c, m);
          return [String(m.id), mq];
        })
      ),
    })) as T;
  }
  if (rawPath.startsWith('/admin/courses/') && rawPath.endsWith('/videos') && method === 'PUT') {
    const cid = Number(rawPath.split('/')[3]);
    const course = db.courses.find((c) => c.id === cid);
    db.moduleQuizzes = db.moduleQuizzes || {};
    if (course) {
      if (body.video_url !== undefined) course.video_url = body.video_url;
      (body.modules || []).forEach((mu: any) => {
        const mod = (course.modules || []).find((m: any) => m.id === mu.module_id);
        if (mod) {
          if (mu.video_url !== undefined && mu.video_url !== mod.video_url) {
            mod.video_url = mu.video_url;
            db.moduleQuizzes![`${cid}-${mod.id}`] = {
              status: 'needs_transcript',
              content_source: 'none',
              generation_mode: 'unavailable',
              question_count: 5,
              passing_score: 70,
              transcript: '',
              questions: [],
            };
          }
          if (mu.video_title) mod.video_title = mu.video_title;
        }
      });
    }
    saveDB(db);
    return (course || {}) as T;
  }
  if (rawPath.startsWith('/admin/courses/') && rawPath.endsWith('/quiz/generate') && method === 'POST') {
    const parts = rawPath.split('/');
    const cid = Number(parts[3]);
    const mid = Number(parts[5]);
    const course = db.courses.find((c) => c.id === cid);
    const mod = (course?.modules || []).find((m: any) => Number(m.id) === mid);
    if (!course || !mod) throw new Error('Module not found.');
    const text = (body.transcript || mod.transcript || body.reading || mod.reading || '').trim();
    if (text.length < 40) throw new Error('Please provide a transcript or lesson content first.');
    const cnt = Math.min(10, Math.max(5, Number(body.question_count || 5)));
    const questions = buildOfflineQuestionsFromText(mod.title, text, cnt);
    const mq = {
      quiz_id: mid,
      status: 'approved',
      content_source: body.transcript ? 'uploaded_transcript' : 'lesson_material',
      generation_mode: 'content_analyzer',
      question_count: questions.length,
      passing_score: Number(body.passing_score || 70),
      transcript: body.transcript || mod.transcript || '',
      questions,
      message: `Generated ${questions.length} validated questions from transcript/lesson content.`,
    };
    db.moduleQuizzes = db.moduleQuizzes || {};
    db.moduleQuizzes[`${cid}-${mid}`] = mq;
    saveDB(db);
    return mq as T;
  }
  if (rawPath.startsWith('/admin/courses/') && rawPath.endsWith('/quiz') && method === 'PUT') {
    const parts = rawPath.split('/');
    const cid = Number(parts[3]);
    const mid = Number(parts[5]);
    db.moduleQuizzes = db.moduleQuizzes || {};
    const prev = db.moduleQuizzes[`${cid}-${mid}`] || {};
    const updated = {
      ...prev,
      ...body,
      content_source: body.questions ? 'manual_admin' : prev.content_source || 'uploaded_transcript',
      generation_mode: body.questions ? 'manual_admin' : prev.generation_mode || 'content_analyzer',
    };
    db.moduleQuizzes[`${cid}-${mid}`] = updated;
    saveDB(db);
    return updated as T;
  }
  if (rawPath === '/admin/courses' && method === 'POST') {
    const c = { id: ++db.nextId, ...body, duration: '6 hours', instructor: 'SkillBridge Faculty', level: 'Beginner', rating: 4.8, enrolled_count: 1, modules: [] };
    db.courses.unshift(c);
    saveDB(db);
    return c as T;
  }
  if (rawPath === '/admin/projects' && method === 'POST') {
    const p = { id: ++db.nextId, ...body, estimated_duration: '2 weeks', learning_objectives: ['Build end-to-end solution'], steps: ['Plan', 'Implement', 'Test'] };
    db.projects.unshift(p);
    saveDB(db);
    return p as T;
  }

  // SKILL SWAP MARKETPLACE (Offline)
  if (rawPath === '/swap/listings' && method === 'GET') {
    const onlyMine = params.get('only_mine') === 'true';
    const level = params.get('level') || 'all';
    const avail = params.get('availability') || 'all';
    const q = (params.get('search') || '').toLowerCase();
    const skillQ = (params.get('skill') || '').toLowerCase();
    return (db.swapListings || [])
      .filter((l) => (onlyMine ? l.user_id === currentUser?.id : l.is_active))
      .filter((l) => (level === 'all' ? true : l.teach_level === level))
      .filter((l) => (avail === 'all' ? true : l.availability === avail))
      .filter((l) => (!skillQ ? true : l.teach_skill.toLowerCase().includes(skillQ) || l.learn_skill.toLowerCase().includes(skillQ)))
      .filter((l) => (!q ? true : `${l.teach_skill} ${l.learn_skill} ${l.student_name || ''} ${l.description || ''}`.toLowerCase().includes(q)))
      .map((l) => {
        const owner = db.users.find((u) => u.id === l.user_id);
        return {
          ...l,
          student_name: l.student_name || owner?.full_name || 'Student',
          education: l.education || owner?.student_profile?.education || 'B.Tech CS',
          skill_level: owner?.student_profile?.skill_level || 'Intermediate',
          learning_credits: owner?.student_profile?.learning_credits || 0,
          completed_swaps: 0,
          is_mine: l.user_id === currentUser?.id,
          has_active_proposal: (db.swapExchanges || []).some((e) => e.listing_id === l.id && e.proposer_id === currentUser?.id && ['pending', 'accepted'].includes(e.status)),
        };
      }) as T;
  }
  if (rawPath === '/swap/listings' && method === 'POST') {
    if (!currentUser) throw new Error('Not authenticated.');
    if ((body.teach_skill || '').trim().toLowerCase() === (body.learn_skill || '').trim().toLowerCase()) {
      throw new Error('Teach skill and learn skill must be different.');
    }
    const item = { id: ++db.nextId, user_id: currentUser.id, ...body, is_active: true, is_demo: false, created_at: new Date().toISOString() };
    db.swapListings = [item, ...(db.swapListings || [])];
    saveDB(db);
    return item as T;
  }
  if (rawPath.startsWith('/swap/listings/') && method === 'PUT') {
    const lid = Number(rawPath.split('/')[3]);
    const item = (db.swapListings || []).find((l) => l.id === lid);
    if (item) Object.assign(item, body);
    saveDB(db);
    return (item || {}) as T;
  }
  if (rawPath.startsWith('/swap/listings/') && method === 'DELETE') {
    const lid = Number(rawPath.split('/')[3]);
    db.swapListings = (db.swapListings || []).filter((l) => l.id !== lid);
    saveDB(db);
    return { ok: true } as T;
  }
  if (rawPath === '/swap/exchanges' && method === 'GET') {
    if (!currentUser) return [] as T;
    return (db.swapExchanges || [])
      .filter((e) => e.proposer_id === currentUser.id || e.recipient_id === currentUser.id)
      .map((e) => ({
        ...e,
        direction: e.proposer_id === currentUser.id ? 'outgoing' : 'incoming',
        my_confirmed: e.proposer_id === currentUser.id ? e.proposer_confirmed : e.recipient_confirmed,
        partner_confirmed: e.proposer_id === currentUser.id ? e.recipient_confirmed : e.proposer_confirmed,
      })) as T;
  }
  if (rawPath === '/swap/exchanges' && method === 'POST') {
    if (!currentUser) throw new Error('Not authenticated.');
    const listing = (db.swapListings || []).find((l) => l.id === body.listing_id);
    if (!listing) throw new Error('Listing not found.');
    if (listing.user_id === currentUser.id) throw new Error('You cannot propose a skill exchange with yourself.');
    const ex = {
      id: ++db.nextId,
      listing_id: listing.id,
      proposer_id: currentUser.id,
      proposer_name: currentUser.full_name,
      recipient_id: listing.user_id,
      recipient_name: listing.student_name || 'Student',
      offered_skill: body.offered_skill,
      requested_skill: listing.teach_skill,
      proposed_schedule: body.proposed_schedule || 'Weekends',
      message: body.message || '',
      status: 'pending',
      proposer_confirmed: false,
      recipient_confirmed: false,
      credits_awarded: false,
      credit_amount: 10,
      created_at: new Date().toISOString(),
    };
    db.swapExchanges = [ex, ...(db.swapExchanges || [])];
    saveDB(db);
    return ex as T;
  }
  if (rawPath.startsWith('/swap/exchanges/') && method === 'POST') {
    const parts = rawPath.split('/');
    const exId = Number(parts[3]);
    const act = parts[4];
    const ex = (db.swapExchanges || []).find((e) => e.id === exId);
    if (!ex) throw new Error('Exchange not found.');
    if (act === 'accept') ex.status = 'accepted';
    if (act === 'decline') ex.status = 'declined';
    if (act === 'cancel') ex.status = 'cancelled';
    if (act === 'confirm') {
      if (ex.credits_awarded || ex.status === 'completed') throw new Error('Credits already awarded.');
      if (currentUser?.id === ex.proposer_id) ex.proposer_confirmed = true;
      else ex.recipient_confirmed = true;
      if (ex.proposer_confirmed && ex.recipient_confirmed && !ex.credits_awarded) {
        ex.status = 'completed';
        ex.credits_awarded = true;
        ex.completed_at = new Date().toISOString();
        [ex.proposer_id, ex.recipient_id].forEach((uid) => {
          const u = db.users.find((x) => x.id === uid);
          if (u?.student_profile) u.student_profile.learning_credits = (u.student_profile.learning_credits || 0) + ex.credit_amount;
          db.creditTransactions = [{ id: ++db.nextId, user_id: uid, exchange_id: ex.id, amount: ex.credit_amount, tx_type: 'skill_swap_completion', reason: `Verified Skill Swap: ${ex.offered_skill} ↔ ${ex.requested_skill}`, created_at: new Date().toISOString() }, ...(db.creditTransactions || [])];
        });
      }
    }
    saveDB(db);
    return ex as T;
  }
  if (rawPath === '/swap/credits') {
    const txs = (db.creditTransactions || []).filter((t) => t.user_id === currentUser?.id);
    return {
      credit_balance: currentUser?.student_profile?.learning_credits || 0,
      completed_exchanges: (db.swapExchanges || []).filter((e) => e.status === 'completed' && (e.proposer_id === currentUser?.id || e.recipient_id === currentUser?.id)).length,
      transactions: txs,
    } as T;
  }

  // AI TEAM FORMATION LAB (Offline)
  if (rawPath === '/teams/projects') return db.projects as T;
  if (rawPath === '/teams/candidates') {
    return db.users.filter((u) => u.role === 'student' && u.student_profile).map((u) => ({ user_id: u.id, full_name: u.full_name, ...u.student_profile })) as T;
  }
  if (rawPath === '/teams/recommend' && method === 'POST') {
    const reqSkills: string[] = body.required_skills || [];
    const stu = currentUser || db.users[0];
    const sp = stu.student_profile;
    const member = {
      user_id: stu.id,
      full_name: stu.full_name,
      education: sp?.education || 'B.Tech CS',
      availability: sp?.availability || body.schedule || 'Weekends',
      technical_skills: sp?.technical_skills || ['Python', 'HTML', 'CSS'],
      assigned_role: 'Project Lead',
      matched_skills: reqSkills.filter((r) => (sp?.technical_skills || []).some((s) => s.toLowerCase() === r.toLowerCase())),
      complementary_skills: [],
      compatibility_score: 85,
      explanation: `Selected as Project Lead on ${body.schedule || 'Weekends'} schedule.`,
    };
    const covered = member.matched_skills;
    const missing = reqSkills.filter((r) => !covered.includes(r));
    return {
      project_id: body.project_id ?? null,
      project_title: body.project_title || 'Team Project',
      description: body.description || '',
      schedule: body.schedule || 'Weekends',
      learning_goal: body.learning_goal || '',
      required_skills: reqSkills,
      covered_skills: covered,
      missing_skills: missing,
      coverage_score: reqSkills.length ? Math.round((covered.length / reqSkills.length) * 100) : 100,
      matching_mode: 'transparent_algorithm',
      ai_summary: 'Transparent Matching Algorithm (on-device mode).',
      members: [member],
    } as T;
  }
  if (rawPath === '/teams' && method === 'GET') return (db.projectTeams || []) as T;
  if (rawPath === '/teams' && method === 'POST') {
    const team = { id: ++db.nextId, creator_id: currentUser?.id, creator_name: currentUser?.full_name || 'Student', is_owner: true, ...body, covered_skills: body.required_skills || [], missing_skills: [], coverage_score: 100, is_demo: false };
    db.projectTeams = [team, ...(db.projectTeams || [])];
    saveDB(db);
    return team as T;
  }
  if (rawPath.startsWith('/teams/') && method === 'PUT') {
    const tid = Number(rawPath.split('/')[2]);
    const t = (db.projectTeams || []).find((x) => x.id === tid);
    if (t) Object.assign(t, body);
    saveDB(db);
    return (t || {}) as T;
  }
  if (rawPath.startsWith('/teams/') && method === 'DELETE') {
    const tid = Number(rawPath.split('/')[2]);
    db.projectTeams = (db.projectTeams || []).filter((x) => x.id !== tid);
    saveDB(db);
    return { ok: true } as T;
  }

  // PUBLIC / SUPPORT / CAREER SUCCESS
  if (rawPath === '/public/courses') return db.courses as T;
  if (rawPath === '/public/jobs') return db.jobs.filter((j) => j.is_active) as T;
  if (rawPath === '/public/support/faqs') {
    return [
      { category: 'Technical Issues', question: 'How does the mobile app work offline?', answer: 'SkillBridge AI runs a built-in on-device engine when no remote server URL is set, persisting your account, assessments, projects, and resumes locally.' },
      { category: 'Job Application Issues', question: 'How is job compatibility calculated?', answer: 'Compatibility uses 50% Skills, 20% Education, 15% Experience, 10% Projects, and 5% Location.' },
    ] as T;
  }
  if (rawPath === '/public/support/assistant' && method === 'POST') {
    return { reply: 'You can explore Skill Assessment, Practical Projects, Smart Job Matches, Resume Builder, and Learning Hub directly on your device, or connect a remote FastAPI URL under Backend API Endpoint on the Login page.', suggested_category: 'Technical Issues' } as T;
  }
  if (rawPath === '/public/support/tickets' && method === 'GET') {
    if (!currentUser) return [] as T;
    return db.tickets.filter((t) => t.user_id === currentUser.id) as T;
  }
  if (rawPath === '/public/support/tickets' && method === 'POST') {
    if (!currentUser) throw new Error('Not authenticated.');
    const t = { id: ++db.nextId, user_id: currentUser.id, ...body, status: 'open', admin_reply: null, created_at: new Date().toISOString() };
    db.tickets.unshift(t);
    saveDB(db);
    return t as T;
  }
  if (rawPath === '/public/career-success') {
    const students = db.users.filter((u) => u.role === 'student');
    return {
      transparency_notice: 'Prototype Transparency: Clearly separates live registered accounts from sample demonstration records.',
      totals: {
        students_enrolled: students.length,
        actual_registered_students: students.filter((s) => !s.is_demo).length,
        sample_demo_students: students.filter((s) => s.is_demo).length,
        courses_completed: db.enrollments.filter((e) => e.completed).length,
        projects_completed: db.submissions.filter((s) => s.status !== 'in_progress').length,
        internship_applications: 0,
        job_applications: db.applications.filter((a) => a.status !== 'saved').length,
        interview_progress_count: db.interviewSessions.length,
        verified_demo_outcomes: db.applications.filter((a) => a.status === 'offered').length,
        verified_real_outcomes: 0,
      },
      record_breakdown: [
        { category: 'Enrolled Students', actual_registered: students.filter((s) => !s.is_demo).length, sample_demo: students.filter((s) => s.is_demo).length, verified_outcomes: 0 },
        { category: 'Course Completions', actual_registered: 0, sample_demo: db.enrollments.filter((e) => e.completed).length, verified_outcomes: db.enrollments.filter((e) => e.completed).length },
        { category: 'Project Submissions', actual_registered: 0, sample_demo: db.submissions.length, verified_outcomes: db.submissions.length },
      ],
      outcome_records: db.applications.map((a) => ({
        id: a.id,
        candidate: db.users.find((u) => u.id === a.student_id)?.full_name || 'Candidate',
        role: db.jobs.find((j) => j.id === a.job_id)?.title || 'Role',
        company: db.jobs.find((j) => j.id === a.job_id)?.company_name || 'Company',
        status: a.status,
        record_type: 'Sample Demonstration Record',
      })),
    } as T;
  }

  return {} as T;
}
