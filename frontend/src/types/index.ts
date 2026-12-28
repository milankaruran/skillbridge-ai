export type Role = 'student' | 'employer' | 'admin';

export interface StudentProfile {
  id: number;
  education: string;
  department: string;
  current_year: string;
  technical_skills: string[];
  career_interests: string[];
  experience_level: string;
  preferred_job_role: string;
  preferred_location: string;
  bio: string;
  phone: string;
  github_url: string;
  linkedin_url: string;
  profile_completion: number;
  skill_level: string;
  career_readiness_score: number;
  learning_credits?: number;
  availability?: string;
}

export interface EmployerProfile {
  id: number;
  company_name: string;
  industry: string;
  company_size: string;
  location: string;
  website: string;
  description: string;
  logo_color: string;
  verified: boolean;
}

export interface User {
  id: number;
  email: string;
  full_name: string;
  role: Role;
  is_demo: boolean;
  created_at?: string;
  student_profile?: StudentProfile;
  employer_profile?: EmployerProfile;
}

export interface NotificationItem {
  id: number;
  title: string;
  message: string;
  link: string;
  is_read: boolean;
  created_at: string;
}
