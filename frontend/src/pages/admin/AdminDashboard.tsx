import React, { useEffect, useState } from 'react';
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { CheckCircle2, Plus, Save, ShieldCheck, Video } from 'lucide-react';
import { AdminModuleQuizEditor } from '../../components/AdminModuleQuizEditor';
import { DashboardLayout } from '../../components/DashboardLayout';
import { apiRequest } from '../../services/api';

export const AdminDashboard: React.FC = () => {
  const [overview, setOverview] = useState<any>(null);
  const [students, setStudents] = useState<any[]>([]);
  const [employers, setEmployers] = useState<any[]>([]);
  const [submissions, setSubmissions] = useState<any[]>([]);
  const [jobs, setJobs] = useState<any[]>([]);
  const [tickets, setTickets] = useState<any[]>([]);
  const [courses, setCourses] = useState<any[]>([]);
  const [tab, setTab] = useState<'analytics' | 'students' | 'employers' | 'submissions' | 'jobs' | 'tickets' | 'courses' | 'catalog'>('analytics');

  const [courseTitle, setCourseTitle] = useState('');
  const [courseCategory, setCourseCategory] = useState('Programming');
  const [courseDesc, setCourseDesc] = useState('');
  const [courseVideoUrl, setCourseVideoUrl] = useState('');
  const [projTitle, setProjTitle] = useState('');
  const [projLevel, setProjLevel] = useState<'beginner' | 'intermediate' | 'advanced'>('beginner');
  const [projDesc, setProjDesc] = useState('');
  const [feedbackMap, setFeedbackMap] = useState<Record<number, string>>({});
  const [replyMap, setReplyMap] = useState<Record<number, string>>({});
  const [courseEdits, setCourseEdits] = useState<Record<number, { video_url: string; modules: Array<{ module_id: number; title: string; video_title: string; video_url: string }> }>>({});
  const [savingCourseId, setSavingCourseId] = useState<number | null>(null);
  const [courseError, setCourseError] = useState('');
  const [toast, setToast] = useState('');

  const loadAll = async () => {
    const [ov, st, em, sub, jb, tk, crs] = await Promise.all([
      apiRequest('/admin/overview'),
      apiRequest('/admin/students'),
      apiRequest('/admin/employers'),
      apiRequest('/admin/submissions'),
      apiRequest('/admin/jobs'),
      apiRequest('/admin/tickets'),
      apiRequest('/admin/courses'),
    ]);
    setOverview(ov);
    setStudents(st);
    setEmployers(em);
    setSubmissions(sub);
    setJobs(jb);
    setTickets(tk);
    setCourses(crs);
    const editMap: typeof courseEdits = {};
    (crs || []).forEach((c: any) => {
      editMap[c.id] = {
        video_url: c.video_url || '',
        modules: (c.modules || []).map((m: any) => ({
          module_id: m.id,
          title: m.title,
          video_title: m.video_title || '',
          video_url: m.video_url || '',
        })),
      };
    });
    setCourseEdits(editMap);
  };

  useEffect(() => {
    loadAll();
  }, []);

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  };

  const handleVerifyEmployer = async (id: number) => {
    await apiRequest(`/admin/employers/${id}/verify`, { method: 'PATCH' });
    await loadAll();
  };

  const handleReviewSubmission = async (id: number) => {
    await apiRequest(`/admin/submissions/${id}/review`, {
      method: 'PATCH',
      body: JSON.stringify({ feedback: feedbackMap[id] || 'Reviewed and approved by SkillBridge mentor.', status: 'reviewed' }),
    });
    notify('Submission reviewed and student notified.');
    await loadAll();
  };

  const handleToggleJob = async (id: number) => {
    await apiRequest(`/admin/jobs/${id}/toggle`, { method: 'PATCH' });
    await loadAll();
  };

  const handleUpdateTicket = async (id: number, status: string) => {
    await apiRequest(`/admin/tickets/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status, admin_reply: replyMap[id] || undefined }),
    });
    notify(`Ticket #${id} updated to ${status}.`);
    await loadAll();
  };

  const handleCreateCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    setCourseError('');
    try {
      await apiRequest('/admin/courses', {
        method: 'POST',
        body: JSON.stringify({
          title: courseTitle,
          category: courseCategory,
          is_free: true,
          price: 0,
          description: courseDesc,
          video_url: courseVideoUrl.trim(),
          skills_taught: [courseCategory],
        }),
      });
      setCourseTitle('');
      setCourseDesc('');
      setCourseVideoUrl('');
      notify('Course added to Learning Hub.');
      await loadAll();
    } catch (err: any) {
      setCourseError(err?.message || 'Could not create course.');
    }
  };

  const handleSaveCourseVideos = async (courseId: number) => {
    const draft = courseEdits[courseId];
    if (!draft) return;
    setSavingCourseId(courseId);
    setCourseError('');
    try {
      const res: any = await apiRequest(`/admin/courses/${courseId}/videos`, {
        method: 'PUT',
        body: JSON.stringify({
          video_url: draft.video_url.trim(),
          modules: draft.modules.map((m) => ({
            module_id: m.module_id,
            video_url: m.video_url.trim(),
            video_title: m.video_title.trim(),
          })),
        }),
      });
      const notes = (res?.quiz_sync_notes || []).join(' ');
      notify(notes ? `Videos saved. ${notes}` : 'Course & module video URLs updated!');
      await loadAll();
    } catch (err: any) {
      setCourseError(err?.message || 'Invalid video URL.');
    } finally {
      setSavingCourseId(null);
    }
  };

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiRequest('/admin/projects', {
      method: 'POST',
      body: JSON.stringify({
        title: projTitle,
        level: projLevel,
        category: 'Full-Stack',
        description: projDesc,
        required_skills: ['Python', 'React'],
      }),
    });
    setProjTitle('');
    setProjDesc('');
    notify('Project blueprint added.');
    await loadAll();
  };

  if (!overview) {
    return (
      <DashboardLayout title="Administrator Console" subtitle="Loading platform telemetry...">
        <div className="h-64 animate-pulse rounded-2xl bg-slate-200 dark:bg-slate-800" />
      </DashboardLayout>
    );
  }

  const m = overview.metrics;

  return (
    <DashboardLayout
      title="SkillBridge AI Admin Console"
      subtitle="Manage students, employers, courses, project reviews, jobs, and support operations."
    >
      {toast && (
        <div className="mb-4 flex items-center gap-2 rounded-xl bg-teal-50 px-4 py-2.5 text-xs font-semibold text-[#0D9488]">
          <CheckCircle2 className="h-4 w-4" /> {toast}
        </div>
      )}

      {/* KPI Strip */}
      <div className="mb-6 grid gap-4 sm:grid-cols-3 lg:grid-cols-6">
        {[
          { label: 'Total Students', val: m.total_students },
          { label: 'Active Learners', val: m.active_learners },
          { label: 'Course Completions', val: m.course_completions },
          { label: 'Project Completions', val: m.project_completions },
          { label: 'Job Applications', val: m.job_applications },
          { label: 'Employers', val: m.total_employers },
        ].map((k) => (
          <div key={k.label} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-card dark:border-slate-800 dark:bg-slate-900">
            <p className="text-[11px] font-semibold text-slate-500">{k.label}</p>
            <p className="mt-1 text-2xl font-extrabold text-[#101828] dark:text-white">{k.val}</p>
          </div>
        ))}
      </div>

      {/* Navigation Tabs */}
      <div className="mb-6 flex flex-wrap gap-2">
        {(
          [
            ['analytics', 'Analytics'],
            ['students', `Students (${students.length})`],
            ['employers', `Employers (${employers.length})`],
            ['submissions', `Project Reviews (${submissions.length})`],
            ['jobs', `Jobs (${jobs.length})`],
            ['tickets', `Support Tickets (${tickets.length})`],
            ['courses', `Courses & Quizzes (${courses.length})`],
            ['catalog', 'Add Course / Project'],
          ] as const
        ).map(([k, label]) => (
          <button
            key={k}
            onClick={() => setTab(k)}
            className={`rounded-xl px-3.5 py-2 text-xs font-bold transition ${
              tab === k
                ? 'bg-[#0D9488] text-white'
                : 'border border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'analytics' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card dark:border-slate-800 dark:bg-slate-900">
            <h3 className="text-sm font-bold text-[#101828] dark:text-white">Platform Activity Funnel (Demo + Live)</h3>
            <div className="mt-4 h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={overview.charts.activity_funnel}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="stage" interval={0} tick={{ fontSize: 10 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#0D9488" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card dark:border-slate-800 dark:bg-slate-900">
            <h3 className="text-sm font-bold text-[#101828] dark:text-white">Monthly Growth Trend (Sample Demo Series)</h3>
            <div className="mt-4 h-72">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={overview.charts.monthly_demo_trend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Line type="monotone" dataKey="students" stroke="#101828" strokeWidth={2.5} />
                  <Line type="monotone" dataKey="completions" stroke="#0D9488" strokeWidth={2.5} />
                  <Line type="monotone" dataKey="applications" stroke="#22D3EE" strokeWidth={2.5} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {tab === 'students' && (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-card dark:border-slate-800 dark:bg-slate-900">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-100 bg-slate-50 text-slate-500 dark:border-slate-800 dark:bg-slate-800">
              <tr>
                <th className="p-3.5">Student</th>
                <th className="p-3.5">Education</th>
                <th className="p-3.5">Readiness</th>
                <th className="p-3.5">Record Type</th>
                <th className="p-3.5">Skills</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {students.map((s) => (
                <tr key={s.id}>
                  <td className="p-3.5 font-semibold">{s.full_name}<br /><span className="font-normal text-slate-400">{s.email}</span></td>
                  <td className="p-3.5">{s.education}</td>
                  <td className="p-3.5 font-bold text-[#0D9488]">{s.readiness}%</td>
                  <td className="p-3.5">
                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${s.is_demo ? 'bg-amber-50 text-amber-700' : 'bg-emerald-50 text-emerald-700'}`}>
                      {s.is_demo ? 'Sample Demo' : 'Live Registered'}
                    </span>
                  </td>
                  <td className="p-3.5">{(s.skills || []).slice(0, 4).join(', ')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'employers' && (
        <div className="grid gap-4 md:grid-cols-2">
          {employers.map((e) => (
            <div key={e.id} className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-card dark:border-slate-800 dark:bg-slate-900">
              <div>
                <h4 className="text-sm font-bold">{e.company_name}</h4>
                <p className="text-xs text-slate-500">{e.industry} • {e.location} • {e.job_count} job(s)</p>
              </div>
              <button
                onClick={() => handleVerifyEmployer(e.id)}
                className={`inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-semibold ${
                  e.verified ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-600'
                }`}
              >
                <ShieldCheck className="h-3.5 w-3.5" /> {e.verified ? 'Verified' : 'Verify'}
              </button>
            </div>
          ))}
        </div>
      )}

      {tab === 'submissions' && (
        <div className="space-y-3">
          {submissions.map((s) => (
            <div key={s.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card dark:border-slate-800 dark:bg-slate-900">
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div>
                  <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-[10px] font-bold uppercase text-[#0D9488]">{s.status}</span>
                  <h4 className="mt-1 text-sm font-bold">{s.project_title} — <span className="font-normal text-slate-500">{s.student_name}</span></h4>
                  <p className="text-xs text-slate-500">Progress: {s.progress_percent}% {s.repo_url && `• ${s.repo_url}`}</p>
                  {s.admin_feedback && <p className="mt-1 text-xs text-emerald-600">Feedback: {s.admin_feedback}</p>}
                </div>
                <div className="flex gap-2">
                  <input
                    value={feedbackMap[s.id] || ''}
                    onChange={(e) => setFeedbackMap({ ...feedbackMap, [s.id]: e.target.value })}
                    placeholder="Write review feedback..."
                    className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
                  />
                  <button
                    onClick={() => handleReviewSubmission(s.id)}
                    className="rounded-xl bg-[#0D9488] px-3 py-1.5 text-xs font-semibold text-white"
                  >
                    Approve
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'jobs' && (
        <div className="space-y-3">
          {jobs.map((j) => (
            <div key={j.id} className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
              <div>
                <h4 className="text-sm font-bold">{j.title} — {j.company_name}</h4>
                <p className="text-xs text-slate-500">{j.location} • {j.employment_type} • {j.applications} applications</p>
              </div>
              <button
                onClick={() => handleToggleJob(j.id)}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold ${j.is_active ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}
              >
                {j.is_active ? 'Active' : 'Disabled'}
              </button>
            </div>
          ))}
        </div>
      )}

      {tab === 'tickets' && (
        <div className="space-y-3">
          {tickets.map((t) => (
            <div key={t.id} className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                <div>
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-bold uppercase dark:bg-slate-800">
                    #{t.id} • {t.category} • {t.status}
                  </span>
                  <h4 className="mt-1.5 text-sm font-bold">{t.subject}</h4>
                  <p className="text-xs text-slate-500">From: {t.user_name} ({t.user_email})</p>
                  <p className="mt-2 text-xs text-slate-600 dark:text-slate-300">{t.description}</p>
                  {t.admin_reply && <p className="mt-2 text-xs font-semibold text-[#0D9488]">Reply: {t.admin_reply}</p>}
                </div>
                <div className="flex flex-col gap-2 sm:w-72">
                  <input
                    value={replyMap[t.id] || ''}
                    onChange={(e) => setReplyMap({ ...replyMap, [t.id]: e.target.value })}
                    placeholder="Admin reply..."
                    className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
                  />
                  <div className="flex gap-1.5">
                    {(['in_progress', 'resolved'] as const).map((st) => (
                      <button
                        key={st}
                        onClick={() => handleUpdateTicket(t.id, st)}
                        className="flex-1 rounded-lg bg-[#101828] py-1.5 text-[11px] font-semibold text-white hover:bg-[#0D9488]"
                      >
                        Mark {st.replace('_', ' ')}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'courses' && (
        <div className="space-y-4">
          {courseError && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-700">
              {courseError}
            </div>
          )}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
            <Video className="mr-1.5 inline h-4 w-4 text-[#0D9488]" />
            Manage video lessons for every course and module. Accepts verified YouTube URLs (<code className="font-mono">youtube.com/watch?v=...</code> or <code className="font-mono">youtu.be/...</code>) or direct <code className="font-mono">.mp4/.webm</code> URLs. Leave blank to mark a module video as unavailable.
          </div>
          {courses.map((c) => {
            const draft = courseEdits[c.id];
            if (!draft) return null;
            return (
              <div key={c.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card dark:border-slate-800 dark:bg-slate-900">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3 dark:border-slate-800">
                  <div>
                    <span className="text-[11px] font-bold uppercase text-[#0D9488]">{c.category} • {c.level}</span>
                    <h4 className="text-base font-bold text-[#101828] dark:text-white">{c.title}</h4>
                  </div>
                  <button
                    type="button"
                    disabled={savingCourseId === c.id}
                    onClick={() => handleSaveCourseVideos(c.id)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#0D9488] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F766E] disabled:opacity-60"
                  >
                    <Save className="h-3.5 w-3.5" /> {savingCourseId === c.id ? 'Saving...' : 'Save Video URLs'}
                  </button>
                </div>

                <div className="mt-3">
                  <label className="block text-[11px] font-semibold text-slate-500">Course Default Video URL</label>
                  <input
                    value={draft.video_url}
                    onChange={(e) =>
                      setCourseEdits({
                        ...courseEdits,
                        [c.id]: { ...draft, video_url: e.target.value },
                      })
                    }
                    placeholder="https://www.youtube.com/watch?v=... or https://.../video.mp4"
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>

                <div className="mt-4 space-y-2.5">
                  {draft.modules.map((m, idx) => {
                    const modObj = (c.modules || []).find((x: any) => Number(x.id) === Number(m.module_id));
                    const quizState = c.module_quizzes?.[String(m.module_id)] || {
                      status: 'needs_transcript',
                      content_source: 'none',
                      generation_mode: 'unavailable',
                      question_count: 5,
                      passing_score: 70,
                      transcript: modObj?.transcript || '',
                      questions: [],
                    };
                    return (
                      <div key={m.module_id} className="rounded-xl bg-[#F8FAFC] p-3 dark:bg-slate-800/60">
                        <div className="grid gap-2 sm:grid-cols-12">
                          <div className="sm:col-span-4">
                            <p className="text-[11px] font-bold text-[#101828] dark:text-white">{m.title}</p>
                            <input
                              value={m.video_title}
                              onChange={(e) => {
                                const nextMods = [...draft.modules];
                                nextMods[idx] = { ...m, video_title: e.target.value };
                                setCourseEdits({ ...courseEdits, [c.id]: { ...draft, modules: nextMods } });
                              }}
                              placeholder="Lesson title"
                              className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] dark:border-slate-700 dark:bg-slate-900"
                            />
                          </div>
                          <div className="sm:col-span-8">
                            <label className="block text-[10px] font-semibold text-slate-500">Module {m.module_id} Video URL</label>
                            <input
                              value={m.video_url}
                              onChange={(e) => {
                                const nextMods = [...draft.modules];
                                nextMods[idx] = { ...m, video_url: e.target.value };
                                setCourseEdits({ ...courseEdits, [c.id]: { ...draft, modules: nextMods } });
                              }}
                              placeholder="https://www.youtube.com/watch?v=... or https://.../lesson.mp4"
                              className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900"
                            />
                          </div>
                        </div>

                        <AdminModuleQuizEditor
                          courseId={c.id}
                          moduleId={m.module_id}
                          moduleTitle={m.title}
                          reading={modObj?.reading || ''}
                          initialQuiz={quizState}
                          onUpdated={loadAll}
                          onNotify={notify}
                        />
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {tab === 'catalog' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <form onSubmit={handleCreateCourse} className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <h3 className="flex items-center gap-1.5 text-sm font-bold"><Plus className="h-4 w-4 text-[#0D9488]" /> Add Free Course</h3>
            {courseError && <p className="text-xs font-semibold text-rose-600">{courseError}</p>}
            <input required value={courseTitle} onChange={(e) => setCourseTitle(e.target.value)} placeholder="Course title" className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800" />
            <select value={courseCategory} onChange={(e) => setCourseCategory(e.target.value)} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800">
              <option>Programming</option>
              <option>Web Development</option>
              <option>Artificial Intelligence</option>
              <option>Data Science</option>
              <option>Database Management</option>
              <option>Communication Skills</option>
            </select>
            <input value={courseVideoUrl} onChange={(e) => setCourseVideoUrl(e.target.value)} placeholder="Video URL (YouTube or .mp4, optional)" className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800" />
            <textarea required rows={3} value={courseDesc} onChange={(e) => setCourseDesc(e.target.value)} placeholder="Course description" className="w-full rounded-xl border border-slate-200 p-3 text-xs dark:border-slate-700 dark:bg-slate-800" />
            <button type="submit" className="rounded-xl bg-[#0D9488] px-4 py-2 text-xs font-semibold text-white">Create Course</button>
          </form>

          <form onSubmit={handleCreateProject} className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <h3 className="flex items-center gap-1.5 text-sm font-bold"><Plus className="h-4 w-4 text-[#0D9488]" /> Add Practical Project</h3>
            <input required value={projTitle} onChange={(e) => setProjTitle(e.target.value)} placeholder="Project title" className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800" />
            <select value={projLevel} onChange={(e) => setProjLevel(e.target.value as any)} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800">
              <option value="beginner">Beginner</option>
              <option value="intermediate">Intermediate</option>
              <option value="advanced">Advanced</option>
            </select>
            <textarea required rows={3} value={projDesc} onChange={(e) => setProjDesc(e.target.value)} placeholder="Project description" className="w-full rounded-xl border border-slate-200 p-3 text-xs dark:border-slate-700 dark:bg-slate-800" />
            <button type="submit" className="rounded-xl bg-[#0D9488] px-4 py-2 text-xs font-semibold text-white">Create Project</button>
          </form>
        </div>
      )}
    </DashboardLayout>
  );
};
