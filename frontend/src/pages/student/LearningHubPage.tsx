import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  Award,
  BookOpen,
  CheckCircle2,
  Clock,
  HelpCircle,
  History,
  Loader2,
  Play,
  PlayCircle,
  RotateCcw,
  Sparkles,
  Star,
  X,
  XCircle,
} from 'lucide-react';
import { DashboardLayout } from '../../components/DashboardLayout';
import { VideoPlayer } from '../../components/VideoPlayer';
import { apiRequest } from '../../services/api';

interface QuizSummary {
  question_count: number;
  passing_score: number;
  status: string;
  content_source: string;
  passed: boolean;
  best_score: number | null;
  attempts_count: number;
}

interface CourseModule {
  id: number;
  title: string;
  duration: string;
  video_title: string;
  video_url?: string;
  reading: string;
  quiz_summary?: QuizSummary;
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

interface StudentQuizQuestion {
  id: string;
  question: string;
  options: string[];
  timestamp_label?: string | null;
  timestamp_seconds?: number | null;
  category?: string;
}

interface GradedQuestionResult {
  question_id: string;
  question: string;
  options: string[];
  selected_option: number;
  correct_option: number;
  is_correct: boolean;
  explanation: string;
  timestamp_label?: string | null;
  timestamp_seconds?: number | null;
  category?: string;
}

interface AttemptSummary {
  id: number;
  attempt_number: number;
  correct_count: number;
  total_questions: number;
  score_percent: number;
  passing_score: number;
  passed: boolean;
  created_at?: string | null;
  results_detail?: GradedQuestionResult[];
}

interface ModuleQuizResponse {
  quiz_id: number;
  course_id: number;
  module_id: number;
  module_title: string;
  video_url: string;
  passing_score: number;
  question_count: number;
  status: string;
  content_source: string;
  generation_mode: string;
  has_transcript: boolean;
  questions: StudentQuizQuestion[];
  unavailable_reason?: string | null;
  passed: boolean;
  best_score: number | null;
  attempts_count: number;
  attempts: AttemptSummary[];
  latest_attempt: AttemptSummary | null;
  module_completed: boolean;
}

const SOURCE_LABELS: Record<string, string> = {
  youtube_captions: 'YouTube Captions',
  uploaded_transcript: 'Uploaded Transcript',
  lesson_transcript: 'Video Lesson Transcript',
  lesson_material: 'Lesson Material',
  manual_admin: 'Instructor Curated',
  none: 'Unavailable',
};

export const LearningHubPage: React.FC = () => {
  const [courses, setCourses] = useState<CourseItem[]>([]);
  const [loadingCourses, setLoadingCourses] = useState(true);
  const [coursesError, setCoursesError] = useState('');
  const [catFilter, setCatFilter] = useState('all');
  const [priceFilter, setPriceFilter] = useState('all');
  const [activeCourse, setActiveCourse] = useState<CourseItem | null>(null);
  const [activeModuleIdx, setActiveModuleIdx] = useState(0);

  const [quizData, setQuizData] = useState<ModuleQuizResponse | null>(null);
  const [quizLoading, setQuizLoading] = useState(false);
  const [quizError, setQuizError] = useState('');
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [submittingQuiz, setSubmittingQuiz] = useState(false);
  const [submitWarning, setSubmitWarning] = useState('');
  const [reviewAttempt, setReviewAttempt] = useState<AttemptSummary | null>(null);
  const [isRetrying, setIsRetrying] = useState(false);
  const [seekRequest, setSeekRequest] = useState<{ seconds: number; nonce: number } | null>(null);

  const loadCourses = async () => {
    setCoursesError('');
    try {
      const params = new URLSearchParams();
      if (catFilter !== 'all') params.set('category', catFilter);
      if (priceFilter !== 'all') params.set('price_filter', priceFilter);
      const res = await apiRequest<CourseItem[]>(`/student/courses?${params.toString()}`);
      setCourses(res);
      if (activeCourse) {
        const updated = res.find((c) => c.id === activeCourse.id) || null;
        setActiveCourse(updated);
      }
      return res;
    } catch (err: any) {
      setCoursesError(err?.message || 'Unable to load courses.');
      return [];
    } finally {
      setLoadingCourses(false);
    }
  };

  useEffect(() => {
    loadCourses();
  }, [catFilter, priceFilter]);

  const loadModuleQuiz = async (courseId: number, moduleId: number) => {
    setQuizLoading(true);
    setQuizError('');
    setSubmitWarning('');
    setAnswers({});
    setReviewAttempt(null);
    setIsRetrying(false);
    try {
      const data = await apiRequest<ModuleQuizResponse>(
        `/student/courses/${courseId}/modules/${moduleId}/quiz`
      );
      setQuizData(data);
      if (data.latest_attempt && !isRetrying) {
        setReviewAttempt(data.latest_attempt);
      }
    } catch (err: any) {
      setQuizData(null);
      setQuizError(err?.message || 'Unable to load module quiz.');
    } finally {
      setQuizLoading(false);
    }
  };

  useEffect(() => {
    if (!activeCourse) return;
    const mod = activeCourse.modules[activeModuleIdx];
    if (mod) {
      loadModuleQuiz(activeCourse.id, mod.id);
    }
  }, [activeCourse?.id, activeModuleIdx]);

  const handleEnrollOrOpen = async (c: CourseItem) => {
    let target = c;
    if (!c.enrollment) {
      await apiRequest(`/student/courses/${c.id}/enroll`, { method: 'POST' });
      const refreshed = await loadCourses();
      target = refreshed.find((item) => item.id === c.id) || c;
    }
    setSeekRequest(null);
    setActiveModuleIdx(0);
    setActiveCourse(target);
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
      // keep playback smooth if background sync fails
    }
  };

  const handleJumpToTimestamp = (seconds?: number | null) => {
    if (seconds === null || seconds === undefined || seconds < 0) return;
    setSeekRequest({ seconds, nonce: Date.now() });
  };

  const handleSubmitQuiz = async () => {
    if (!activeCourse || !quizData) return;
    const mod = activeCourse.modules[activeModuleIdx];
    if (!mod) return;

    const unanswered = quizData.questions.filter((q) => answers[q.id] === undefined);
    if (unanswered.length > 0) {
      setSubmitWarning(
        `Please answer all ${quizData.questions.length} questions before submitting (${unanswered.length} remaining).`
      );
      return;
    }

    setSubmitWarning('');
    setSubmittingQuiz(true);
    try {
      const res = await apiRequest<{
        attempt: AttemptSummary;
        best_score: number;
        passed_ever: boolean;
        attempts_count: number;
        module_completed: boolean;
        enrollment: CourseItem['enrollment'];
      }>(`/student/courses/${activeCourse.id}/modules/${mod.id}/quiz/submit`, {
        method: 'POST',
        body: JSON.stringify({ answers }),
      });

      setReviewAttempt(res.attempt);
      setIsRetrying(false);
      setQuizData((prev) =>
        prev
          ? {
              ...prev,
              passed: res.passed_ever,
              best_score: res.best_score,
              attempts_count: res.attempts_count,
              latest_attempt: res.attempt,
              attempts: [res.attempt, ...prev.attempts],
              module_completed: res.module_completed,
            }
          : prev
      );
      setCourses((prev) =>
        prev.map((c) => (c.id === activeCourse.id ? { ...c, enrollment: res.enrollment } : c))
      );
      setActiveCourse((prev) =>
        prev && prev.id === activeCourse.id ? { ...prev, enrollment: res.enrollment } : prev
      );
      await loadCourses();
    } catch (err: any) {
      setSubmitWarning(err?.message || 'Unable to submit quiz. Please try again.');
    } finally {
      setSubmittingQuiz(false);
    }
  };

  const handleRetryQuiz = () => {
    setAnswers({});
    setSubmitWarning('');
    setReviewAttempt(null);
    setIsRetrying(true);
  };

  const categories = [
    'all',
    'Programming',
    'Web Development',
    'Artificial Intelligence',
    'Data Science',
    'Database Management',
    'Communication Skills',
  ];

  return (
    <DashboardLayout
      title="Affordable Learning Hub"
      subtitle="Watch verified video lessons, study guided notes, and pass video-grounded module quizzes to earn certificates."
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

      {coursesError && (
        <div className="mb-4 flex items-center justify-between rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700">
          <span>{coursesError}</span>
          <button onClick={loadCourses} className="font-bold underline">
            Retry
          </button>
        </div>
      )}

      {loadingCourses ? (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-64 animate-pulse rounded-2xl bg-slate-200 dark:bg-slate-800" />
          ))}
        </div>
      ) : courses.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900">
          No courses match the selected filters.
        </div>
      ) : (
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
                    <span
                      key={s}
                      className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                    >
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
                  <span>
                    {c.modules.length} modules • {c.enrolled_count} learners
                  </span>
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
                      <div
                        className="h-1.5 rounded-full bg-[#0D9488]"
                        style={{ width: `${c.enrollment.progress_percent}%` }}
                      />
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
      )}

      {/* Course Player + Video-Based Module Quiz Modal */}
      {activeCourse && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3 sm:p-4">
          <div className="max-h-[94vh] w-full max-w-5xl overflow-y-auto rounded-2xl bg-white p-4 shadow-2xl dark:bg-slate-900 sm:p-6">
            <div className="flex items-start justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
              <div>
                <span className="text-xs font-bold uppercase text-[#0D9488]">{activeCourse.category}</span>
                <h3 className="text-xl font-bold text-[#101828] dark:text-white">{activeCourse.title}</h3>
                {activeCourse.enrollment && (
                  <p className="mt-0.5 text-xs text-slate-500">
                    Course Progress: <strong className="text-[#0D9488]">{activeCourse.enrollment.progress_percent}%</strong>{' '}
                    ({activeCourse.enrollment.completed_lessons?.length || 0}/{activeCourse.modules.length} modules passed)
                  </p>
                )}
              </div>
              <button
                onClick={() => setActiveCourse(null)}
                aria-label="Close course player"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {activeCourse.enrollment?.certificate_code && (
              <div className="mt-4 flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200">
                <div className="flex items-center gap-2">
                  <Award className="h-5 w-5 text-emerald-600" />
                  <div>
                    <p className="font-bold">Demo Course Completion Certificate Unlocked!</p>
                    <p>
                      Verification ID: <strong>{activeCourse.enrollment.certificate_code}</strong>
                    </p>
                  </div>
                </div>
              </div>
            )}

            <div className="mt-4 grid gap-5 md:grid-cols-12">
              {/* Left Column: Module Navigation */}
              <div className="space-y-2.5 md:col-span-4">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Course Modules</p>
                {activeCourse.modules.map((m, idx) => {
                  const done = activeCourse.enrollment?.completed_lessons?.includes(m.id);
                  const vp = activeCourse.enrollment?.video_progress?.[String(m.id)];
                  const qsum = m.quiz_summary;
                  return (
                    <button
                      key={m.id}
                      onClick={() => {
                        setSeekRequest(null);
                        setActiveModuleIdx(idx);
                      }}
                      className={`w-full rounded-xl border p-3.5 text-left text-xs transition ${
                        activeModuleIdx === idx
                          ? 'border-[#0D9488] bg-teal-50/70 font-semibold text-[#0D9488] dark:bg-teal-950/50 dark:text-[#22D3EE]'
                          : 'border-slate-200 hover:border-slate-300 dark:border-slate-700'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="line-clamp-2 leading-snug">{m.title}</span>
                        {done && <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />}
                      </div>

                      <div className="mt-2 flex flex-wrap items-center justify-between gap-1 text-[10px] text-slate-400">
                        <span className="inline-flex items-center gap-1">
                          <PlayCircle className="h-3 w-3" /> {m.duration}
                        </span>
                        {vp && vp.percent > 0 && (
                          <span className="font-semibold text-[#0D9488] dark:text-[#22D3EE]">
                            {vp.percent}% watched
                          </span>
                        )}
                      </div>

                      {qsum && (
                        <div className="mt-1.5 flex items-center justify-between text-[10px]">
                          <span className="text-slate-500 dark:text-slate-400">
                            {qsum.question_count > 0
                              ? `${qsum.question_count} Qs • Pass ${qsum.passing_score}%`
                              : 'Transcript needed'}
                          </span>
                          {qsum.best_score !== null && qsum.best_score !== undefined && (
                            <span
                              className={`rounded-full px-1.5 py-0.5 font-bold ${
                                qsum.passed
                                  ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                                  : 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                              }`}
                            >
                              Best: {qsum.best_score}%
                            </span>
                          )}
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Right Column: Dark Video Player + Reading Material + Video-Based Module Quiz */}
              {activeCourse.modules[activeModuleIdx] && (
                <div className="space-y-4 md:col-span-8">
                  {(() => {
                    const mod = activeCourse.modules[activeModuleIdx];
                    const vp = activeCourse.enrollment?.video_progress?.[String(mod.id)];
                    const effectiveVideoUrl = mod.video_url || activeCourse.video_url || '';
                    const totalQ = quizData?.questions?.length || 0;
                    const answeredCount = Object.keys(answers).length;
                    const answerPct = totalQ > 0 ? Math.round((answeredCount / totalQ) * 100) : 0;

                    return (
                      <>
                        <VideoPlayer
                          key={`${activeCourse.id}-${mod.id}-${effectiveVideoUrl}`}
                          videoUrl={effectiveVideoUrl}
                          title={mod.video_title || mod.title}
                          durationLabel={mod.duration}
                          initialTimeSeconds={vp?.watched_seconds || 0}
                          savedPercent={vp?.percent || 0}
                          seekRequest={seekRequest}
                          onProgress={(watched, total) =>
                            handleVideoProgress(activeCourse.id, mod.id, watched, total)
                          }
                        />

                        {/* Reading Material */}
                        <div className="rounded-xl bg-[#F8FAFC] p-4 dark:bg-slate-800">
                          <h4 className="flex items-center gap-1.5 text-xs font-bold uppercase text-[#0D9488]">
                            <BookOpen className="h-3.5 w-3.5" /> Reading Material
                          </h4>
                          <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                            {mod.reading}
                          </p>
                        </div>

                        {/* Module Quiz Section */}
                        <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 dark:border-slate-700 dark:bg-slate-900/60">
                          {quizLoading ? (
                            <div className="space-y-3 py-4">
                              <div className="flex items-center gap-2 text-xs font-semibold text-[#0D9488]">
                                <Loader2 className="h-4 w-4 animate-spin" />
                                Loading video-based module quiz...
                              </div>
                              <div className="h-16 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" />
                              <div className="h-16 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" />
                            </div>
                          ) : quizError ? (
                            <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-700 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-200">
                              <p className="flex items-center gap-1.5 font-bold">
                                <AlertCircle className="h-4 w-4" /> Could not load module quiz
                              </p>
                              <p className="mt-1">{quizError}</p>
                              <button
                                onClick={() => loadModuleQuiz(activeCourse.id, mod.id)}
                                className="mt-2 inline-flex items-center gap-1 rounded-lg bg-rose-600 px-3 py-1.5 text-[11px] font-semibold text-white"
                              >
                                <RotateCcw className="h-3 w-3" /> Retry Loading Quiz
                              </button>
                            </div>
                          ) : !quizData || quizData.status === 'needs_transcript' || quizData.questions.length === 0 ? (
                            <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 text-xs text-amber-800 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-200">
                              <p className="flex items-center gap-1.5 font-bold">
                                <HelpCircle className="h-4 w-4" /> Module Quiz Pending Transcript
                              </p>
                              <p className="mt-1 leading-relaxed">
                                {quizData?.unavailable_reason ||
                                  'No captions, uploaded transcript, or approved questions are available for this module video yet.'}
                              </p>
                            </div>
                          ) : (
                            <div className="space-y-4">
                              {/* Quiz Header */}
                              <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
                                <div>
                                  <div className="flex flex-wrap items-center gap-2">
                                    <h4 className="flex items-center gap-1.5 text-sm font-bold text-[#101828] dark:text-white">
                                      <Sparkles className="h-4 w-4 text-[#0D9488]" /> Module Quiz
                                    </h4>
                                    <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-[10px] font-bold text-[#0D9488] dark:bg-teal-950/60 dark:text-[#22D3EE]">
                                      {SOURCE_LABELS[quizData.content_source] || quizData.content_source}
                                    </span>
                                    {quizData.module_completed && (
                                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700">
                                        <CheckCircle2 className="h-3 w-3" /> Passed & Completed
                                      </span>
                                    )}
                                  </div>
                                  <p className="mt-1 text-[11px] text-slate-500">
                                    {quizData.questions.length} Questions • Passing Score:{' '}
                                    <strong>{quizData.passing_score}%</strong>
                                    {quizData.best_score !== null && ` • Best Score: ${quizData.best_score}%`}
                                  </p>
                                </div>

                                {reviewAttempt && (
                                  <button
                                    type="button"
                                    onClick={handleRetryQuiz}
                                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#0D9488] px-3 py-1.5 text-xs font-semibold text-[#0D9488] transition hover:bg-teal-50 dark:hover:bg-teal-950/40"
                                  >
                                    <RotateCcw className="h-3.5 w-3.5" />
                                    {reviewAttempt.passed ? 'Retake Quiz' : 'Retry Quiz'}
                                  </button>
                                )}
                              </div>

                              {/* Submitted Review State OR Interactive Questions */}
                              {reviewAttempt ? (
                                <div className="space-y-4">
                                  <div
                                    className={`rounded-xl border p-4 ${
                                      reviewAttempt.passed
                                        ? 'border-emerald-200 bg-emerald-50/80 text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-100'
                                        : 'border-amber-200 bg-amber-50/80 text-amber-900 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-100'
                                    }`}
                                  >
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                      <div className="flex items-center gap-2">
                                        {reviewAttempt.passed ? (
                                          <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                                        ) : (
                                          <XCircle className="h-5 w-5 text-amber-600" />
                                        )}
                                        <div>
                                          <p className="text-sm font-bold">
                                            {reviewAttempt.passed
                                              ? `Passed! ${reviewAttempt.score_percent}% (${reviewAttempt.correct_count}/${reviewAttempt.total_questions} correct)`
                                              : `Score: ${reviewAttempt.score_percent}% (${reviewAttempt.correct_count}/${reviewAttempt.total_questions} correct) — Need ${reviewAttempt.passing_score}% to pass`}
                                          </p>
                                          <p className="text-[11px] opacity-85">
                                            Attempt #{reviewAttempt.attempt_number} •{' '}
                                            {reviewAttempt.passed
                                              ? 'Module marked complete and saved to your progress.'
                                              : 'Review the explanations and video timestamps below, then click Retry Quiz.'}
                                          </p>
                                        </div>
                                      </div>
                                    </div>
                                  </div>

                                  {/* Detailed Per-Question Explanations + Video Timestamp Links */}
                                  <div className="space-y-3">
                                    {(reviewAttempt.results_detail || []).map((item, qIdx) => (
                                      <div
                                        key={item.question_id}
                                        className={`rounded-xl border p-3.5 text-xs ${
                                          item.is_correct
                                            ? 'border-emerald-200 bg-emerald-50/30 dark:border-emerald-900/60 dark:bg-emerald-950/10'
                                            : 'border-rose-200 bg-rose-50/30 dark:border-rose-900/60 dark:bg-rose-950/10'
                                        }`}
                                      >
                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                          <span className="font-bold text-[#101828] dark:text-white">
                                            Q{qIdx + 1}. {item.question}
                                          </span>
                                          <div className="flex items-center gap-1.5">
                                            {item.category && (
                                              <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-semibold uppercase text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                                                {item.category}
                                              </span>
                                            )}
                                            {item.timestamp_label && item.timestamp_seconds !== null && item.timestamp_seconds !== undefined && (
                                              <button
                                                type="button"
                                                onClick={() => handleJumpToTimestamp(item.timestamp_seconds)}
                                                className="inline-flex items-center gap-1 rounded-full bg-[#101828] px-2.5 py-0.5 text-[10px] font-bold text-[#22D3EE] hover:bg-[#0D9488] hover:text-white"
                                              >
                                                <Play className="h-2.5 w-2.5" /> {item.timestamp_label}
                                              </button>
                                            )}
                                          </div>
                                        </div>

                                        <div className="mt-2.5 space-y-1">
                                          {item.options.map((opt, optIdx) => {
                                            const isCorr = optIdx === item.correct_option;
                                            const isUser = optIdx === item.selected_option;
                                            return (
                                              <div
                                                key={optIdx}
                                                className={`flex items-center justify-between rounded-lg px-2.5 py-1.5 ${
                                                  isCorr
                                                    ? 'bg-emerald-100/80 font-semibold text-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-200'
                                                    : isUser
                                                    ? 'bg-rose-100/80 font-semibold text-rose-900 dark:bg-rose-950/60 dark:text-rose-200'
                                                    : 'text-slate-600 dark:text-slate-300'
                                                }`}
                                              >
                                                <span>{opt}</span>
                                                <span className="ml-2 shrink-0 text-[10px] font-bold">
                                                  {isCorr ? 'Correct Answer' : isUser ? 'Your Answer' : ''}
                                                </span>
                                              </div>
                                            );
                                          })}
                                        </div>

                                        <p className="mt-2 rounded-lg bg-slate-50 px-3 py-2 text-[11px] leading-relaxed text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                                          <strong className="text-[#0D9488]">Explanation:</strong> {item.explanation}
                                        </p>
                                      </div>
                                    ))}
                                  </div>

                                  {quizData.attempts.length > 1 && (
                                    <div className="rounded-xl border border-slate-100 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-800/50">
                                      <p className="flex items-center gap-1.5 text-[11px] font-bold text-slate-600 dark:text-slate-300">
                                        <History className="h-3.5 w-3.5 text-[#0D9488]" /> Attempt History
                                      </p>
                                      <div className="mt-2 flex flex-wrap gap-2">
                                        {quizData.attempts.slice(0, 6).map((a) => (
                                          <span
                                            key={a.id}
                                            className={`rounded-lg px-2.5 py-1 text-[10px] font-bold ${
                                              a.passed
                                                ? 'bg-emerald-100 text-emerald-700'
                                                : 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200'
                                            }`}
                                          >
                                            #{a.attempt_number}: {a.score_percent}% ({a.passed ? 'Passed' : 'Failed'})
                                          </span>
                                        ))}
                                      </div>
                                    </div>
                                  )}
                                </div>
                              ) : (
                                /* Interactive Quiz Answering Form */
                                <div className="space-y-4">
                                  {/* Progress Indicator */}
                                  <div>
                                    <div className="flex justify-between text-[11px] font-semibold text-slate-500">
                                      <span>
                                        Answered {answeredCount} of {totalQ}
                                      </span>
                                      <span className="text-[#0D9488]">{answerPct}% Ready</span>
                                    </div>
                                    <div className="mt-1 h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800">
                                      <div
                                        className="h-1.5 rounded-full bg-[#0D9488] transition-all"
                                        style={{ width: `${answerPct}%` }}
                                      />
                                    </div>
                                  </div>

                                  {quizData.questions.map((q, qIdx) => (
                                    <div
                                      key={q.id}
                                      className="rounded-xl border border-slate-200 bg-[#F8FAFC]/60 p-3.5 dark:border-slate-700 dark:bg-slate-800/40"
                                    >
                                      <div className="flex flex-wrap items-start justify-between gap-2">
                                        <p className="text-xs font-semibold text-[#101828] dark:text-white">
                                          {qIdx + 1}. {q.question}
                                        </p>
                                        <div className="flex items-center gap-1.5">
                                          {q.category && (
                                            <span className="rounded bg-slate-200/70 px-2 py-0.5 text-[10px] font-semibold uppercase text-slate-600 dark:bg-slate-700 dark:text-slate-300">
                                              {q.category}
                                            </span>
                                          )}
                                          {q.timestamp_label && q.timestamp_seconds !== null && q.timestamp_seconds !== undefined && (
                                            <button
                                              type="button"
                                              onClick={() => handleJumpToTimestamp(q.timestamp_seconds)}
                                              title="Jump video to this lesson segment"
                                              className="inline-flex items-center gap-1 rounded-full bg-[#101828] px-2 py-0.5 text-[10px] font-bold text-[#22D3EE] hover:bg-[#0D9488] hover:text-white"
                                            >
                                              <Play className="h-2.5 w-2.5" /> {q.timestamp_label}
                                            </button>
                                          )}
                                        </div>
                                      </div>

                                      <div className="mt-2.5 space-y-1.5">
                                        {q.options.map((opt, optIdx) => {
                                          const selected = answers[q.id] === optIdx;
                                          return (
                                            <label
                                              key={optIdx}
                                              className={`flex cursor-pointer items-center gap-2.5 rounded-lg border px-3 py-2 text-xs transition ${
                                                selected
                                                  ? 'border-[#0D9488] bg-teal-50/70 font-semibold text-[#101828] dark:bg-teal-950/40 dark:text-white'
                                                  : 'border-transparent hover:bg-white dark:hover:bg-slate-800'
                                              }`}
                                            >
                                              <input
                                                type="radio"
                                                name={`mod-${mod.id}-q-${q.id}`}
                                                checked={selected}
                                                onChange={() =>
                                                  setAnswers((prev) => ({ ...prev, [q.id]: optIdx }))
                                                }
                                                className="accent-[#0D9488]"
                                              />
                                              <span>{opt}</span>
                                            </label>
                                          );
                                        })}
                                      </div>
                                    </div>
                                  ))}

                                  {submitWarning && (
                                    <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-700">
                                      {submitWarning}
                                    </p>
                                  )}

                                  <div className="flex flex-wrap items-center justify-between gap-3">
                                    <span className="text-[11px] text-slate-400">
                                      Passing threshold: {quizData.passing_score}%
                                    </span>
                                    <button
                                      type="button"
                                      disabled={submittingQuiz}
                                      onClick={handleSubmitQuiz}
                                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#0D9488] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-[#0F766E] disabled:opacity-60"
                                    >
                                      {submittingQuiz ? (
                                        <>
                                          <Loader2 className="h-3.5 w-3.5 animate-spin" /> Grading Quiz...
                                        </>
                                      ) : (
                                        'Submit Quiz'
                                      )}
                                    </button>
                                  </div>
                                </div>
                              )}
                            </div>
                          )}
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
