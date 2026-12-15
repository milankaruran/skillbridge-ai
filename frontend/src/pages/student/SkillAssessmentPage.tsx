import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowRight, CheckCircle2, ClipboardCheck, History, Sparkles, XCircle } from 'lucide-react';
import { DashboardLayout } from '../../components/DashboardLayout';
import { useAuth } from '../../context/AuthContext';
import { apiRequest } from '../../services/api';

interface Question {
  id: number;
  category: string;
  difficulty: string;
  question_text: string;
  options: string[];
  skill_tag: string;
}

interface AssessmentReport {
  result_id?: number;
  id?: number;
  overall_score: number;
  category_scores: Record<string, number>;
  strengths: string[];
  weaknesses: string[];
  missing_skills: string[];
  recommended_courses: Array<{ id: number; title: string; level: string; is_free: boolean }>;
  recommended_projects: Array<{ id: number; title: string; level: string }>;
  suggested_career_paths: string[];
  ai_summary: string;
  review?: Array<{
    question_id: number;
    category: string;
    question_text: string;
    selected_option: number;
    correct_option: number;
    is_correct: boolean;
    explanation: string;
  }>;
  created_at?: string;
}

export const SkillAssessmentPage: React.FC = () => {
  const { user, refreshUser } = useAuth();
  const sp = user?.student_profile;

  const [step, setStep] = useState<'intake' | 'quiz' | 'report'>('intake');
  const [name, setName] = useState(user?.full_name || '');
  const [education, setEducation] = useState(sp?.education || 'B.Tech Computer Science');
  const [department, setDepartment] = useState(sp?.department || 'Computer Science & Engineering');
  const [currentYear, setCurrentYear] = useState(sp?.current_year || '3rd Year');
  const [skillsInput, setSkillsInput] = useState((sp?.technical_skills || ['Python', 'HTML', 'CSS', 'JavaScript']).join(', '));
  const [interestsInput, setInterestsInput] = useState((sp?.career_interests || ['Full-Stack Development', 'AI Engineering']).join(', '));
  const [experienceLevel, setExperienceLevel] = useState(sp?.experience_level || 'Beginner');
  const [preferredRole, setPreferredRole] = useState(sp?.preferred_job_role || 'Junior Full-Stack Developer');

  const [assessmentId, setAssessmentId] = useState<number | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [report, setReport] = useState<AssessmentReport | null>(null);
  const [history, setHistory] = useState<AssessmentReport[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    apiRequest<AssessmentReport[]>('/student/assessment/history')
      .then((res) => {
        setHistory(res);
      })
      .catch(() => {});
  }, []);

  const handleStart = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await apiRequest<{ assessment_id: number; questions: Question[] }>('/student/assessment/start', {
        method: 'POST',
        body: JSON.stringify({
          name,
          education,
          department,
          current_year: currentYear,
          technical_skills: skillsInput.split(',').map((s) => s.trim()).filter(Boolean),
          career_interests: interestsInput.split(',').map((s) => s.trim()).filter(Boolean),
          experience_level: experienceLevel,
          preferred_job_role: preferredRole,
        }),
      });
      setAssessmentId(res.assessment_id);
      setQuestions(res.questions);
      setAnswers({});
      setStep('quiz');
    } catch (err: any) {
      setError(err?.message || 'Could not start assessment.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmitQuiz = async () => {
    if (!assessmentId) return;
    if (Object.keys(answers).length < questions.length) {
      setError(`Please answer all ${questions.length} questions (${Object.keys(answers).length}/${questions.length} answered).`);
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      const payload = {
        assessment_id: assessmentId,
        answers: questions.map((q) => ({ question_id: q.id, selected_option: answers[q.id] })),
      };
      const res = await apiRequest<AssessmentReport>('/student/assessment/submit', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setReport(res);
      setStep('report');
      await refreshUser();
      const updatedHist = await apiRequest<AssessmentReport[]>('/student/assessment/history');
      setHistory(updatedHist);
    } catch (err: any) {
      setError(err?.message || 'Failed to evaluate assessment.');
    } finally {
      setSubmitting(false);
    }
  };

  const chartData = report
    ? Object.entries(report.category_scores).map(([category, score]) => ({
        category: category.replace('Database Management', 'Databases').replace('Logical Reasoning', 'Logic'),
        score,
      }))
    : [];

  return (
    <DashboardLayout
      title="AI Skill Assessment"
      subtitle="Evaluate your technical & analytical readiness across 6 core dimensions."
    >
      {/* Step Indicator */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-3 text-xs font-bold">
          <span className={`rounded-lg px-3 py-1.5 ${step === 'intake' ? 'bg-[#0D9488] text-white' : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'}`}>
            1. Profile Intake
          </span>
          <span className="text-slate-400">→</span>
          <span className={`rounded-lg px-3 py-1.5 ${step === 'quiz' ? 'bg-[#0D9488] text-white' : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'}`}>
            2. Interactive Test
          </span>
          <span className="text-slate-400">→</span>
          <span className={`rounded-lg px-3 py-1.5 ${step === 'report' ? 'bg-[#0D9488] text-white' : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'}`}>
            3. AI Report & Roadmap
          </span>
        </div>

        {history.length > 0 && step === 'intake' && (
          <button
            onClick={() => {
              setReport(history[0]);
              setStep('report');
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-[#0D9488] hover:bg-teal-50 dark:border-slate-700"
          >
            <History className="h-3.5 w-3.5" /> View Latest Report ({history[0].overall_score}%)
          </button>
        )}
      </div>

      {error && (
        <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {/* STEP 1: PROFILE INTAKE */}
      {step === 'intake' && (
        <form
          onSubmit={handleStart}
          className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="mb-5 flex items-center gap-2.5">
            <ClipboardCheck className="h-5 w-5 text-[#0D9488]" />
            <h2 className="text-lg font-bold text-[#101828] dark:text-white">Step 1: Student Profile & Career Target</h2>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">Full Name</label>
              <input required value={name} onChange={(e) => setName(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">Education</label>
              <input required value={education} onChange={(e) => setEducation(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">Department</label>
              <input required value={department} onChange={(e) => setDepartment(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">Current Year</label>
              <select value={currentYear} onChange={(e) => setCurrentYear(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white">
                <option>1st Year</option>
                <option>2nd Year</option>
                <option>3rd Year</option>
                <option>Final Year</option>
                <option>Recent Graduate</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">Technical Skills (comma-separated)</label>
              <input required value={skillsInput} onChange={(e) => setSkillsInput(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">Career Interests</label>
              <input required value={interestsInput} onChange={(e) => setInterestsInput(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">Experience Level</label>
              <select value={experienceLevel} onChange={(e) => setExperienceLevel(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white">
                <option>Beginner</option>
                <option>Intermediate</option>
                <option>Advanced</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">Preferred Job Role</label>
              <input required value={preferredRole} onChange={(e) => setPreferredRole(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
            </div>
          </div>

          <div className="mt-6 flex justify-end">
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-xl bg-[#0D9488] px-6 py-3 text-sm font-semibold text-white hover:bg-[#0F766E]"
            >
              {submitting ? 'Generating Assessment...' : 'Start Skill Assessment'}
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </form>
      )}

      {/* STEP 2: QUESTIONNAIRE */}
      {step === 'quiz' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-5 py-3.5 dark:border-slate-800 dark:bg-slate-900">
            <span className="text-sm font-bold text-[#101828] dark:text-white">
              Answered: {Object.keys(answers).length} / {questions.length}
            </span>
            <button onClick={() => setStep('intake')} className="text-xs font-semibold text-slate-500 hover:underline">
              ← Back to Profile
            </button>
          </div>

          {questions.map((q, idx) => (
            <div
              key={q.id}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="mb-2 flex items-center justify-between">
                <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-[11px] font-bold text-[#0D9488] dark:bg-teal-950 dark:text-[#22D3EE]">
                  Q{idx + 1} • {q.category}
                </span>
                <span className="text-[11px] font-medium capitalize text-slate-400">{q.difficulty}</span>
              </div>
              <p className="text-sm font-semibold text-[#101828] dark:text-white">{q.question_text}</p>
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                {q.options.map((opt, optIdx) => {
                  const selected = answers[q.id] === optIdx;
                  return (
                    <button
                      key={optIdx}
                      type="button"
                      onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: optIdx }))}
                      className={`rounded-xl border px-3.5 py-2.5 text-left text-xs font-medium transition ${
                        selected
                          ? 'border-[#0D9488] bg-teal-50 font-semibold text-[#0D9488] dark:bg-teal-950/60 dark:text-[#22D3EE]'
                          : 'border-slate-200 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800'
                      }`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}

          <div className="flex justify-end pt-2">
            <button
              onClick={handleSubmitQuiz}
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-xl bg-[#0D9488] px-6 py-3 text-sm font-semibold text-white shadow-soft hover:bg-[#0F766E]"
            >
              {submitting ? 'Evaluating Answers...' : 'Submit & Generate AI Report'}
              <Sparkles className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* STEP 3: REPORT & CHARTS */}
      {step === 'report' && report && (
        <div className="space-y-6">
          {/* Summary Banner */}
          <div className="rounded-2xl border border-teal-200 bg-gradient-to-r from-[#101828] via-[#134E4A] to-[#0D9488] p-6 text-white shadow-soft">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-[#22D3EE]">
                  <Sparkles className="h-3.5 w-3.5" /> Personalized AI Assessment Report
                </span>
                <h2 className="mt-2 text-2xl font-extrabold">Overall Skill Score: {report.overall_score}%</h2>
                <p className="mt-2 max-w-3xl text-sm leading-relaxed text-teal-50">{report.ai_summary}</p>
              </div>
              <button
                onClick={() => setStep('intake')}
                className="shrink-0 rounded-xl bg-white px-4 py-2.5 text-xs font-bold text-[#101828] hover:bg-slate-100"
              >
                Retake Assessment
              </button>
            </div>
          </div>

          {/* Charts */}
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card dark:border-slate-800 dark:bg-slate-900">
              <h3 className="text-sm font-bold text-[#101828] dark:text-white">Competency Radar</h3>
              <div className="mt-3 h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <RadarChart data={chartData}>
                    <PolarGrid stroke="#CBD5E1" />
                    <PolarAngleAxis dataKey="category" tick={{ fontSize: 11, fill: '#64748B' }} />
                    <PolarRadiusAxis domain={[0, 100]} tick={{ fontSize: 10 }} />
                    <Radar name="Score" dataKey="score" stroke="#0D9488" fill="#0D9488" fillOpacity={0.35} />
                    <Tooltip />
                  </RadarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card dark:border-slate-800 dark:bg-slate-900">
              <h3 className="text-sm font-bold text-[#101828] dark:text-white">Category Breakdown (%)</h3>
              <div className="mt-3 h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} layout="vertical" margin={{ left: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 11 }} />
                    <YAxis dataKey="category" type="category" width={95} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="score" fill="#0D9488" radius={[0, 6, 6, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Strengths, Weaknesses, Missing Skills & Career Paths */}
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-600">Strengths</h4>
              <ul className="mt-3 space-y-1.5 text-xs font-medium">
                {report.strengths.map((s) => (
                  <li key={s} className="flex items-center gap-1.5">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" /> {s}
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <h4 className="text-xs font-bold uppercase tracking-wider text-amber-600">Focus Areas</h4>
              <ul className="mt-3 space-y-1.5 text-xs font-medium">
                {(report.weaknesses.length ? report.weaknesses : ['No major weak categories']).map((w) => (
                  <li key={w} className="text-slate-600 dark:text-slate-300">• {w}</li>
                ))}
              </ul>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <h4 className="text-xs font-bold uppercase tracking-wider text-rose-600">Missing Target Skills</h4>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {(report.missing_skills.length ? report.missing_skills : ['Core skills covered']).map((m) => (
                  <span key={m} className="rounded-md bg-rose-50 px-2 py-0.5 text-xs font-semibold text-rose-700 dark:bg-rose-950 dark:text-rose-300">
                    {m}
                  </span>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <h4 className="text-xs font-bold uppercase tracking-wider text-[#0D9488]">Suggested Career Paths</h4>
              <ul className="mt-3 space-y-1.5 text-xs font-semibold text-[#101828] dark:text-white">
                {report.suggested_career_paths.map((p) => (
                  <li key={p}>→ {p}</li>
                ))}
              </ul>
            </div>
          </div>

          {/* Recommendations */}
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-[#101828] dark:text-white">Recommended Courses</h3>
                <Link to="/learning" className="text-xs font-semibold text-[#0D9488] hover:underline">Open Learning Hub →</Link>
              </div>
              <div className="mt-3 space-y-2">
                {report.recommended_courses.map((c) => (
                  <div key={c.id} className="flex items-center justify-between rounded-xl bg-[#F8FAFC] p-3 text-xs dark:bg-slate-800">
                    <span className="font-semibold">{c.title}</span>
                    <span className="rounded bg-teal-50 px-2 py-0.5 font-bold text-[#0D9488]">{c.is_free ? 'FREE' : c.level}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-[#101828] dark:text-white">Recommended Practical Projects</h3>
                <Link to="/projects" className="text-xs font-semibold text-[#0D9488] hover:underline">Open Project Hub →</Link>
              </div>
              <div className="mt-3 space-y-2">
                {report.recommended_projects.map((p) => (
                  <div key={p.id} className="flex items-center justify-between rounded-xl bg-[#F8FAFC] p-3 text-xs dark:bg-slate-800">
                    <span className="font-semibold">{p.title}</span>
                    <span className="rounded bg-indigo-50 px-2 py-0.5 font-bold capitalize text-indigo-700">{p.level}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Question Answer Review if just completed */}
          {report.review && report.review.length > 0 && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <h3 className="mb-3 text-sm font-bold text-[#101828] dark:text-white">Answer Explanations</h3>
              <div className="space-y-2.5">
                {report.review.map((r) => (
                  <div key={r.question_id} className="rounded-xl border border-slate-100 p-3 text-xs dark:border-slate-800">
                    <div className="flex items-center gap-2 font-semibold">
                      {r.is_correct ? (
                        <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                      ) : (
                        <XCircle className="h-4 w-4 text-rose-500" />
                      )}
                      <span>{r.question_text}</span>
                    </div>
                    <p className="mt-1 pl-6 text-slate-500">{r.explanation}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </DashboardLayout>
  );
};
