import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  Briefcase,
  CheckCircle2,
  ClipboardCheck,
  Edit3,
  FileText,
  FolderGit2,
  MessageSquare,
  Repeat,
  Sparkles,
  TrendingUp,
  Users,
  X,
} from 'lucide-react';
import { DashboardLayout } from '../../components/DashboardLayout';
import { useAuth } from '../../context/AuthContext';
import { apiRequest } from '../../services/api';

interface DashboardData {
  welcome_name: string;
  profile_completion: number;
  skill_level: string;
  career_readiness_score: number;
  learning_progress: number;
  courses_enrolled: number;
  courses_completed: number;
  projects_completed: number;
  projects_in_progress: number;
  jobs_applied: number;
  latest_assessment: {
    overall_score: number;
    category_scores: Record<string, number>;
    ai_summary: string;
  } | null;
  recommended_courses: Array<{
    id: number;
    title: string;
    category: string;
    level: string;
    duration: string;
    is_free: boolean;
    price: number;
  }>;
  recommended_projects: Array<{
    id: number;
    title: string;
    level: string;
    category: string;
    estimated_duration: string;
    required_skills: string[];
  }>;
  top_job_matches: Array<{
    id: number;
    title: string;
    company_name: string;
    location: string;
    employment_type: string;
    match_score: number;
    matching_skills: string[];
    missing_skills: string[];
    is_demo: boolean;
  }>;
  upcoming_tasks: Array<{ title: string; link: string; priority: string }>;
  ai_mode: string;
}

export const StudentDashboard: React.FC = () => {
  const { user, refreshUser } = useAuth();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editOpen, setEditOpen] = useState(false);

  const [skillsText, setSkillsText] = useState('');
  const [roleText, setRoleText] = useState('');
  const [locText, setLocText] = useState('');
  const [eduText, setEduText] = useState('');
  const [bioText, setBioText] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  const loadDashboard = async () => {
    setLoading(true);
    try {
      const res = await apiRequest<DashboardData>('/student/dashboard');
      setData(res);
    } catch (err: any) {
      setError(err?.message || 'Unable to load dashboard.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const openProfileEditor = () => {
    const sp = user?.student_profile;
    setSkillsText((sp?.technical_skills || []).join(', '));
    setRoleText(sp?.preferred_job_role || '');
    setLocText(sp?.preferred_location || '');
    setEduText(sp?.education || '');
    setBioText(sp?.bio || '');
    setEditOpen(true);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const skills = skillsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      await apiRequest('/auth/profile', {
        method: 'PUT',
        body: JSON.stringify({
          technical_skills: skills,
          preferred_job_role: roleText,
          preferred_location: locText,
          education: eduText,
          bio: bioText,
        }),
      });
      await refreshUser();
      await loadDashboard();
      setEditOpen(false);
    } catch (err: any) {
      setError(err?.message || 'Failed to update profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  const featureCards = [
    { title: 'My Learning', desc: `${data?.courses_enrolled ?? 0} enrolled • ${data?.courses_completed ?? 0} completed`, to: '/learning', icon: BookOpen, color: 'bg-teal-50 text-[#0D9488] dark:bg-teal-950 dark:text-[#22D3EE]' },
    { title: 'Skill Assessment', desc: data?.latest_assessment ? `Last score: ${data.latest_assessment.overall_score}%` : 'Take 6-category AI test', to: '/assessment', icon: ClipboardCheck, color: 'bg-sky-50 text-sky-600 dark:bg-sky-950 dark:text-sky-300' },
    { title: 'Recommended Projects', desc: `${data?.projects_completed ?? 0} completed • ${data?.projects_in_progress ?? 0} active`, to: '/projects', icon: FolderGit2, color: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-300' },
    { title: 'Job Matches', desc: `${data?.jobs_applied ?? 0} active applications`, to: '/jobs', icon: Briefcase, color: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-300' },
    { title: 'My Resume', desc: 'Templates, AI audit & PDF export', to: '/resume', icon: FileText, color: 'bg-amber-50 text-amber-600 dark:bg-amber-950 dark:text-amber-300' },
    { title: 'Interview Preparation', desc: 'Technical, HR & mock drills', to: '/interview', icon: MessageSquare, color: 'bg-purple-50 text-purple-600 dark:bg-purple-950 dark:text-purple-300' },
    { title: 'Skill Swap Market', desc: `${user?.student_profile?.learning_credits ?? 0} verified credits • Peer exchange`, to: '/skill-swap', icon: Repeat, color: 'bg-teal-50 text-[#0D9488] dark:bg-teal-950 dark:text-[#22D3EE]' },
    { title: 'AI Team Formation Lab', desc: 'Form balanced project squads', to: '/team-lab', icon: Users, color: 'bg-sky-50 text-sky-600 dark:bg-sky-950 dark:text-sky-300' },
    { title: 'Career Progress', desc: 'Readiness charts & milestones', to: '/career-progress', icon: TrendingUp, color: 'bg-cyan-50 text-cyan-700 dark:bg-cyan-950 dark:text-cyan-300' },
  ];

  return (
    <DashboardLayout
      title={`Welcome back, ${data?.welcome_name || user?.full_name || 'Student'}`}
      subtitle="Track your skill readiness, practical portfolio, and AI-matched opportunities."
    >
      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 animate-pulse rounded-2xl bg-slate-200 dark:bg-slate-800" />
          ))}
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-700">{error}</div>
      ) : (
        data && (
          <div className="space-y-6">
            {/* Top KPI Strip */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card dark:border-slate-800 dark:bg-slate-900">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-500">Profile Completion</span>
                  <button
                    onClick={openProfileEditor}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#0D9488] hover:underline"
                  >
                    <Edit3 className="h-3.5 w-3.5" /> Edit
                  </button>
                </div>
                <p className="mt-2 text-2xl font-extrabold text-[#101828] dark:text-white">{data.profile_completion}%</p>
                <div className="mt-2.5 h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800">
                  <div className="h-2 rounded-full bg-[#0D9488]" style={{ width: `${data.profile_completion}%` }} />
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card dark:border-slate-800 dark:bg-slate-900">
                <span className="text-xs font-semibold text-slate-500">Current Skill Level</span>
                <p className="mt-2 text-2xl font-extrabold text-[#101828] dark:text-white">{data.skill_level}</p>
                <p className="mt-1.5 text-xs text-slate-500">
                  Target: {user?.student_profile?.preferred_job_role || 'Full-Stack Developer'}
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card dark:border-slate-800 dark:bg-slate-900">
                <span className="text-xs font-semibold text-slate-500">Learning Progress</span>
                <p className="mt-2 text-2xl font-extrabold text-[#101828] dark:text-white">{data.learning_progress}%</p>
                <div className="mt-2.5 h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800">
                  <div className="h-2 rounded-full bg-[#22D3EE]" style={{ width: `${data.learning_progress}%` }} />
                </div>
              </div>

              <div className="rounded-2xl border border-teal-200 bg-gradient-to-br from-[#101828] to-[#134E4A] p-5 text-white shadow-soft dark:border-teal-900">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-teal-200">Career Readiness</span>
                  <Sparkles className="h-4 w-4 text-[#22D3EE]" />
                </div>
                <p className="mt-2 text-2xl font-extrabold">{data.career_readiness_score}%</p>
                <p className="mt-1.5 text-xs text-teal-100">
                  {data.career_readiness_score >= 75 ? 'Strong placement momentum' : 'Keep completing projects & drills'}
                </p>
              </div>
            </div>

            {/* 7 Quick Action Dashboard Cards */}
            <div>
              <h2 className="mb-3 text-sm font-bold uppercase tracking-wider text-slate-500">
                Core Career Modules
              </h2>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {featureCards.map((card) => {
                  const Icon = card.icon;
                  return (
                    <Link
                      key={card.title}
                      to={card.to}
                      className="group flex items-start gap-3.5 rounded-2xl border border-slate-200 bg-white p-4 shadow-card transition hover:-translate-y-0.5 hover:border-[#0D9488] dark:border-slate-800 dark:bg-slate-900"
                    >
                      <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${card.color}`}>
                        <Icon className="h-5 w-5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between">
                          <p className="text-sm font-bold text-[#101828] group-hover:text-[#0D9488] dark:text-white">
                            {card.title}
                          </p>
                          <ArrowRight className="h-4 w-4 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-[#0D9488]" />
                        </div>
                        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{card.desc}</p>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </div>

            {/* Upcoming Tasks & Top Job Matches */}
            <div className="grid gap-6 lg:grid-cols-12">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card dark:border-slate-800 dark:bg-slate-900 lg:col-span-5">
                <h3 className="text-base font-bold text-[#101828] dark:text-white">Upcoming Action Plan</h3>
                <p className="mt-0.5 text-xs text-slate-500">Recommended next steps based on your activity</p>
                <div className="mt-4 space-y-2.5">
                  {data.upcoming_tasks.map((t) => (
                    <Link
                      key={t.title}
                      to={t.link}
                      className="flex items-center justify-between rounded-xl border border-slate-100 bg-[#F8FAFC] p-3 transition hover:border-[#0D9488] dark:border-slate-800 dark:bg-slate-800/60"
                    >
                      <div className="flex items-center gap-2.5">
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-[#0D9488]" />
                        <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">{t.title}</span>
                      </div>
                      <span className="rounded-md bg-teal-50 px-2 py-0.5 text-[10px] font-bold text-[#0D9488] dark:bg-teal-950 dark:text-[#22D3EE]">
                        {t.priority}
                      </span>
                    </Link>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card dark:border-slate-800 dark:bg-slate-900 lg:col-span-7">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-base font-bold text-[#101828] dark:text-white">Top AI Job Matches (Demo)</h3>
                    <p className="mt-0.5 text-xs text-slate-500">Ranked by 5-factor compatibility algorithm</p>
                  </div>
                  <Link to="/jobs" className="text-xs font-semibold text-[#0D9488] hover:underline">
                    View all 15 →
                  </Link>
                </div>
                <div className="mt-4 space-y-3">
                  {data.top_job_matches.map((job) => (
                    <div
                      key={job.id}
                      className="flex flex-col justify-between gap-3 rounded-xl border border-slate-100 bg-[#F8FAFC] p-3.5 dark:border-slate-800 dark:bg-slate-800/60 sm:flex-row sm:items-center"
                    >
                      <div>
                        <p className="text-sm font-bold text-[#101828] dark:text-white">{job.title}</p>
                        <p className="text-xs text-slate-500">
                          {job.company_name} • {job.location} • {job.employment_type}
                        </p>
                        <div className="mt-1.5 flex flex-wrap gap-1">
                          {job.matching_skills.slice(0, 3).map((s) => (
                            <span key={s} className="rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                              ✓ {s}
                            </span>
                          ))}
                          {job.missing_skills.slice(0, 2).map((s) => (
                            <span key={s} className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                              Missing: {s}
                            </span>
                          ))}
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="text-right">
                          <span className="text-lg font-extrabold text-[#0D9488] dark:text-[#22D3EE]">
                            {job.match_score}%
                          </span>
                          <p className="text-[10px] text-slate-400">Match</p>
                        </div>
                        <Link
                          to="/jobs"
                          className="rounded-xl bg-[#101828] px-3 py-2 text-xs font-semibold text-white hover:bg-[#0D9488]"
                        >
                          Inspect
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Recommended Courses & Recommended Projects */}
            <div className="grid gap-6 lg:grid-cols-2">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card dark:border-slate-800 dark:bg-slate-900">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-bold text-[#101828] dark:text-white">Recommended Courses</h3>
                  <Link to="/learning" className="text-xs font-semibold text-[#0D9488] hover:underline">Browse Hub →</Link>
                </div>
                <div className="mt-4 space-y-2.5">
                  {data.recommended_courses.map((c) => (
                    <Link
                      key={c.id}
                      to="/learning"
                      className="flex items-center justify-between rounded-xl border border-slate-100 p-3 hover:border-[#0D9488] dark:border-slate-800"
                    >
                      <div>
                        <p className="text-sm font-semibold text-[#101828] dark:text-white">{c.title}</p>
                        <p className="text-xs text-slate-500">{c.category} • {c.level} • {c.duration}</p>
                      </div>
                      <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${c.is_free ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200'}`}>
                        {c.is_free ? 'FREE' : `₹${c.price}`}
                      </span>
                    </Link>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card dark:border-slate-800 dark:bg-slate-900">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-bold text-[#101828] dark:text-white">Recommended Practical Projects</h3>
                  <Link to="/projects" className="text-xs font-semibold text-[#0D9488] hover:underline">Project Hub →</Link>
                </div>
                <div className="mt-4 space-y-2.5">
                  {data.recommended_projects.map((p) => (
                    <Link
                      key={p.id}
                      to="/projects"
                      className="flex items-center justify-between rounded-xl border border-slate-100 p-3 hover:border-[#0D9488] dark:border-slate-800"
                    >
                      <div>
                        <p className="text-sm font-semibold text-[#101828] dark:text-white">{p.title}</p>
                        <p className="text-xs text-slate-500">
                          {p.category} • {p.estimated_duration} • {(p.required_skills || []).slice(0, 3).join(', ')}
                        </p>
                      </div>
                      <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-bold capitalize text-[#0D9488] dark:bg-teal-950 dark:text-[#22D3EE]">
                        {p.level}
                      </span>
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )
      )}

      {/* Edit Profile Modal */}
      {editOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl dark:bg-slate-900">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
              <h3 className="text-lg font-bold text-[#101828] dark:text-white">Update Student Profile</h3>
              <button onClick={() => setEditOpen(false)} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSaveProfile} className="mt-4 space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">Education</label>
                <input
                  value={eduText}
                  onChange={(e) => setEduText(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">Technical Skills (comma-separated)</label>
                <input
                  value={skillsText}
                  onChange={(e) => setSkillsText(e.target.value)}
                  placeholder="Python, React, SQL, FastAPI"
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">Preferred Job Role</label>
                  <input
                    value={roleText}
                    onChange={(e) => setRoleText(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">Preferred Location</label>
                  <input
                    value={locText}
                    onChange={(e) => setLocText(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">Short Bio</label>
                <textarea
                  rows={2}
                  value={bioText}
                  onChange={(e) => setBioText(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setEditOpen(false)} className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold">
                  Cancel
                </button>
                <button type="submit" disabled={savingProfile} className="rounded-xl bg-[#0D9488] px-4 py-2 text-sm font-semibold text-white">
                  {savingProfile ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};
