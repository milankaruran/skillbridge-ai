import React, { useEffect, useState } from 'react';
import { Award, BookOpen, CheckCircle2, Clock, PlayCircle, Star, X } from 'lucide-react';
import { DashboardLayout } from '../../components/DashboardLayout';
import { VideoPlayer } from '../../components/VideoPlayer';
import { apiRequest } from '../../services/api';

interface CourseModule {
  id: number;
  title: string;
  duration: string;
  video_title: string;
  video_url?: string;
  reading: string;
  quiz: {
    question: string;
    options: string[];
    correct: number;
  };
}

interface VideoProgressEntry {
  watched_seconds: number;
  duration_seconds: number;
  percent: number;
  completed: boolean;
  updated_at?: string;
}

interface CourseItem {
  id: number;
  title: string;
  category: string;
  level: string;
  instructor: string;
  duration: string;
  price: number;
  is_free: boolean;
  description: string;
  video_url?: string;
  skills_taught: string[];
  modules: CourseModule[];
  rating: number;
  enrolled_count: number;
  enrollment: {
    id: number;
    progress_percent: number;
    completed_lessons: number[];
    video_progress?: Record<string, VideoProgressEntry>;
    quiz_score: number | null;
    completed: boolean;
    certificate_code: string | null;
  } | null;
}

export const LearningHubPage: React.FC = () => {
  const [courses, setCourses] = useState<CourseItem[]>([]);
  const [catFilter, setCatFilter] = useState('all');
  const [priceFilter, setPriceFilter] = useState('all');
  const [activeCourse, setActiveCourse] = useState<CourseItem | null>(null);
  const [activeModuleIdx, setActiveModuleIdx] = useState(0);
  const [quizChoice, setQuizChoice] = useState<number | null>(null);
  const [quizFeedback, setQuizFeedback] = useState('');

  const loadCourses = async () => {
    const params = new URLSearchParams();
    if (catFilter !== 'all') params.set('category', catFilter);
    if (priceFilter !== 'all') params.set('price_filter', priceFilter);
    const res = await apiRequest<CourseItem[]>(`/student/courses?${params.toString()}`);
    setCourses(res);
    if (activeCourse) {
      const updated = res.find((c) => c.id === activeCourse.id) || null;
      setActiveCourse(updated);
    }
  };

  useEffect(() => {
    loadCourses();
  }, [catFilter, priceFilter]);

  const handleEnrollOrOpen = async (c: CourseItem) => {
    let target = c;
    if (!c.enrollment) {
      await apiRequest(`/student/courses/${c.id}/enroll`, { method: 'POST' });
      const params = new URLSearchParams();
      if (catFilter !== 'all') params.set('category', catFilter);
      if (priceFilter !== 'all') params.set('price_filter', priceFilter);
      const refreshed = await apiRequest<CourseItem[]>(`/student/courses?${params.toString()}`);
      setCourses(refreshed);
      target = refreshed.find((item) => item.id === c.id) || c;
    }
    setActiveCourse(target);
    setActiveModuleIdx(0);
    setQuizChoice(null);
    setQuizFeedback('');
  };

  const handleVideoProgress = async (
    courseId: number,
    lessonId: number,
    watchedSeconds: number,
    durationSeconds: number
  ) => {
    try {
      const res = await apiRequest<{ video_progress: Record<string, VideoProgressEntry> }>(
        `/student/courses/${courseId}/lesson/${lessonId}/video-progress`,
        {
          method: 'POST',
          body: JSON.stringify({
            watched_seconds: watchedSeconds,
            duration_seconds: durationSeconds,
          }),
        }
      );
      setCourses((prev) =>
        prev.map((c) =>
          c.id === courseId && c.enrollment
            ? { ...c, enrollment: { ...c.enrollment, video_progress: res.video_progress } }
            : c
        )
      );
      setActiveCourse((prev) =>
        prev && prev.id === courseId && prev.enrollment
          ? { ...prev, enrollment: { ...prev.enrollment, video_progress: res.video_progress } }
          : prev
      );
    } catch {
      // keep playback uninterrupted if background sync fails
    }
  };

  const handleCompleteModule = async (mod: CourseModule) => {
    if (!activeCourse) return;
    if (quizChoice === null) {
      setQuizFeedback('Please select an answer for the module check quiz.');
      return;
    }
    const correct = quizChoice === mod.quiz.correct;
    const score = correct ? 100 : 65;
    await apiRequest(`/student/courses/${activeCourse.id}/lesson/${mod.id}/complete?quiz_score=${score}`, {
      method: 'POST',
    });
    setQuizFeedback(correct ? 'Correct! Module marked complete.' : 'Module marked complete (review the highlighted concept).');
    await loadCourses();
  };

  const categories = ['all', 'Programming', 'Web Development', 'Artificial Intelligence', 'Data Science', 'Database Management', 'Communication Skills'];

  return (
    <DashboardLayout
      title="Affordable Learning Hub"
      subtitle="Free foundational tracks & transparent low-cost advanced courses with quizzes and certificates."
    >
      {/* Filters */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setCatFilter(cat)}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                catFilter === cat
                  ? 'bg-[#0D9488] text-white'
                  : 'border border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
              }`}
            >
              {cat === 'all' ? 'All Categories' : cat}
            </button>
          ))}
        </div>

        <select
          value={priceFilter}
          onChange={(e) => setPriceFilter(e.target.value)}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold dark:border-slate-700 dark:bg-slate-900"
        >
          <option value="all">All Pricing</option>
          <option value="free">Free Courses Only</option>
          <option value="paid">Affordable Paid Tracks</option>
        </select>
      </div>

      {/* Courses Grid */}
      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {courses.map((c) => (
          <div
            key={c.id}
            className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-card dark:border-slate-800 dark:bg-slate-900"
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                  {c.category}
                </span>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-extrabold ${
                    c.is_free ? 'bg-emerald-100 text-emerald-700' : 'bg-teal-50 text-[#0D9488]'
                  }`}
                >
                  {c.is_free ? 'FREE' : `₹${c.price} (Demo)`}
                </span>
              </div>

              <h3 className="mt-3 text-base font-bold text-[#101828] dark:text-white">{c.title}</h3>
              <p className="mt-1 text-xs text-slate-500">
                {c.instructor} • {c.level} • <Clock className="inline h-3 w-3" /> {c.duration}
              </p>
              <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">{c.description}</p>

              <div className="mt-3 flex flex-wrap gap-1.5">
                {c.skills_taught.map((s) => (
                  <span key={s} className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    {s}
                  </span>
                ))}
              </div>
            </div>

            <div className="mt-5 border-t border-slate-100 pt-4 dark:border-slate-800">
              <div className="mb-3 flex items-center justify-between text-xs text-slate-500">
                <span className="inline-flex items-center gap-1 font-semibold text-amber-500">
                  <Star className="h-3.5 w-3.5 fill-amber-400" /> {c.rating}
                </span>
                <span>{c.enrolled_count} learners</span>
              </div>

              {c.enrollment && (
                <div className="mb-3">
                  <div className="flex justify-between text-[11px] font-semibold">
                    <span className="text-[#0D9488]">
                      {c.enrollment.completed ? 'Completed' : 'In Progress'}
                    </span>
                    <span>{c.enrollment.progress_percent}%</span>
                  </div>
                  <div className="mt-1 h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800">
                    <div className="h-1.5 rounded-full bg-[#0D9488]" style={{ width: `${c.enrollment.progress_percent}%` }} />
                  </div>
                  {c.enrollment.certificate_code && (
                    <p className="mt-1.5 flex items-center gap-1 text-[11px] font-bold text-emerald-600">
                      <Award className="h-3.5 w-3.5" /> Cert: {c.enrollment.certificate_code}
                    </p>
                  )}
                </div>
              )}

              <button
                onClick={() => handleEnrollOrOpen(c)}
                className="w-full rounded-xl bg-[#101828] py-2.5 text-xs font-semibold text-white transition hover:bg-[#0D9488] dark:bg-[#0D9488] dark:hover:bg-[#0F766E]"
              >
                {c.enrollment ? 'Continue Course' : c.is_free ? 'Enroll Free' : 'Unlock Demo Course'}
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Course Player Modal */}
      {activeCourse && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl dark:bg-slate-900">
            <div className="flex items-start justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
              <div>
                <span className="text-xs font-bold uppercase text-[#0D9488]">{activeCourse.category}</span>
                <h3 className="text-xl font-bold text-[#101828] dark:text-white">{activeCourse.title}</h3>
              </div>
              <button onClick={() => setActiveCourse(null)} className="rounded-lg p-1 text-slate-400">
                <X className="h-5 w-5" />
              </button>
            </div>

            {activeCourse.enrollment?.certificate_code && (
              <div className="mt-4 flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200">
                <div className="flex items-center gap-2">
                  <Award className="h-5 w-5 text-emerald-600" />
                  <div>
                    <p className="font-bold">Demo Course Completion Certificate Unlocked!</p>
                    <p>Verification ID: <strong>{activeCourse.enrollment.certificate_code}</strong></p>
                  </div>
                </div>
              </div>
            )}

            <div className="mt-4 grid gap-4 md:grid-cols-12">
              <div className="space-y-2 md:col-span-4">
                {activeCourse.modules.map((m, idx) => {
                  const done = activeCourse.enrollment?.completed_lessons?.includes(m.id);
                  const vp = activeCourse.enrollment?.video_progress?.[String(m.id)];
                  return (
                    <button
                      key={m.id}
                      onClick={() => {
                        setActiveModuleIdx(idx);
                        setQuizChoice(null);
                        setQuizFeedback('');
                      }}
                      className={`w-full rounded-xl border p-3 text-left text-xs transition ${
                        activeModuleIdx === idx
                          ? 'border-[#0D9488] bg-teal-50/70 font-semibold text-[#0D9488] dark:bg-teal-950/50'
                          : 'border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="line-clamp-2">{m.title}</span>
                        {done && <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />}
                      </div>
                      <div className="mt-1.5 flex items-center justify-between text-[10px] text-slate-400">
                        <span className="inline-flex items-center gap-1">
                          <PlayCircle className="h-3 w-3" /> {m.duration}
                        </span>
                        {vp && vp.percent > 0 && (
                          <span className="font-semibold text-[#0D9488] dark:text-[#22D3EE]">
                            {vp.percent}% watched
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>

              {activeCourse.modules[activeModuleIdx] && (
                <div className="space-y-4 md:col-span-8">
                  {(() => {
                    const mod = activeCourse.modules[activeModuleIdx];
                    const vp = activeCourse.enrollment?.video_progress?.[String(mod.id)];
                    const effectiveVideoUrl = mod.video_url || activeCourse.video_url || '';
                    return (
                      <>
                        <VideoPlayer
                          key={`${activeCourse.id}-${mod.id}-${effectiveVideoUrl}`}
                          videoUrl={effectiveVideoUrl}
                          title={mod.video_title || mod.title}
                          durationLabel={mod.duration}
                          initialTimeSeconds={vp?.watched_seconds || 0}
                          savedPercent={vp?.percent || 0}
                          onProgress={(watched, total) =>
                            handleVideoProgress(activeCourse.id, mod.id, watched, total)
                          }
                        />

                        <div className="rounded-xl bg-[#F8FAFC] p-4 dark:bg-slate-800">
                          <h4 className="flex items-center gap-1.5 text-xs font-bold uppercase text-[#0D9488]">
                            <BookOpen className="h-3.5 w-3.5" /> Reading Material
                          </h4>
                          <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                            {mod.reading}
                          </p>
                        </div>

                        <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-700">
                          <h4 className="text-xs font-bold text-[#101828] dark:text-white">Module Quiz</h4>
                          <p className="mt-1 text-xs font-medium">{mod.quiz.question}</p>
                          <div className="mt-2.5 space-y-1.5">
                            {mod.quiz.options.map((opt, idx) => (
                              <label key={idx} className="flex cursor-pointer items-center gap-2 text-xs">
                                <input
                                  type="radio"
                                  name={`mod-${mod.id}`}
                                  checked={quizChoice === idx}
                                  onChange={() => setQuizChoice(idx)}
                                  className="accent-[#0D9488]"
                                />
                                <span>{opt}</span>
                              </label>
                            ))}
                          </div>
                          {quizFeedback && (
                            <p className="mt-2 text-xs font-semibold text-[#0D9488]">{quizFeedback}</p>
                          )}
                          <button
                            onClick={() => handleCompleteModule(mod)}
                            className="mt-3 rounded-xl bg-[#0D9488] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F766E]"
                          >
                            Submit Quiz & Complete Module
                          </button>
                        </div>
                      </>
                    );
                  })()}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};
