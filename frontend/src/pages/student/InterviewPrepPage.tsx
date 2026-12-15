import React, { useEffect, useState } from 'react';
import { Award, CheckCircle2, Eye, Play, Sparkles, XCircle } from 'lucide-react';
import { DashboardLayout } from '../../components/DashboardLayout';
import { apiRequest } from '../../services/api';

interface InterviewQ {
  id: number;
  category: string;
  question_type: string;
  difficulty: string;
  question_text: string;
  options: string[];
  correct_option: number;
  sample_answer: string;
  explanation: string;
}

interface SessionResult {
  id: number;
  category: string;
  mode: string;
  questions_answered: number;
  correct_count: number;
  score: number;
  feedback: string;
  created_at?: string;
  details?: Array<{
    question_id: number;
    question_text: string;
    is_correct: boolean;
    explanation: string;
    sample_answer: string;
  }>;
}

export const InterviewPrepPage: React.FC = () => {
  const categories = ['Python', 'Java', 'Web Development', 'SQL', 'Data Structures', 'Communication Skills'];
  const [selectedCategory, setSelectedCategory] = useState<string>('Python');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [mode, setMode] = useState<'practice' | 'mock'>('practice');

  const [questions, setQuestions] = useState<InterviewQ[]>([]);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [revealed, setRevealed] = useState<Record<number, boolean>>({});
  const [sessionResult, setSessionResult] = useState<SessionResult | null>(null);
  const [history, setHistory] = useState<SessionResult[]>([]);
  const [submitting, setSubmitting] = useState(false);

  const loadQuestions = async () => {
    const params = new URLSearchParams();
    if (selectedCategory !== 'all') params.set('category', selectedCategory);
    if (typeFilter !== 'all') params.set('question_type', typeFilter);
    const res = await apiRequest<InterviewQ[]>(`/student/interview/questions?${params.toString()}`);
    setQuestions(res);
    setAnswers({});
    setRevealed({});
    setSessionResult(null);
  };

  const loadHistory = async () => {
    const res = await apiRequest<SessionResult[]>('/student/interview/history');
    setHistory(res);
  };

  useEffect(() => {
    loadQuestions();
  }, [selectedCategory, typeFilter]);

  useEffect(() => {
    loadHistory();
  }, []);

  const handleSubmitSession = async () => {
    if (questions.length === 0) return;
    setSubmitting(true);
    try {
      const payload = {
        category: selectedCategory,
        mode,
        answers: questions.map((q) => ({
          question_id: q.id,
          selected_option: answers[q.id] ?? null,
        })),
      };
      const res = await apiRequest<SessionResult>('/student/interview/submit', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setSessionResult(res);
      await loadHistory();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DashboardLayout
      title="Interview Preparation Hub"
      subtitle="Practice technical, HR, aptitude & coding questions or run a scored mock interview."
    >
      {/* Category & Mode Controls */}
      <div className="mb-6 space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-card dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                  selectedCategory === cat
                    ? 'bg-[#0D9488] text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800"
            >
              <option value="all">All Question Types</option>
              <option value="technical">Technical</option>
              <option value="coding">Coding</option>
              <option value="hr">HR / Behavioral</option>
              <option value="aptitude">Aptitude</option>
            </select>

            <div className="flex rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
              <button
                onClick={() => { setMode('practice'); setSessionResult(null); }}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold ${mode === 'practice' ? 'bg-white text-[#101828] shadow-sm dark:bg-slate-700 dark:text-white' : 'text-slate-500'}`}
              >
                Practice
              </button>
              <button
                onClick={() => { setMode('mock'); setSessionResult(null); setRevealed({}); }}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold ${mode === 'mock' ? 'bg-white text-[#101828] shadow-sm dark:bg-slate-700 dark:text-white' : 'text-slate-500'}`}
              >
                Mock Simulation
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Session Result Banner */}
      {sessionResult && (
        <div className="mb-6 rounded-2xl border border-teal-200 bg-gradient-to-r from-[#101828] to-[#134E4A] p-6 text-white shadow-soft">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-[#22D3EE]">
                <Award className="h-3.5 w-3.5" /> {sessionResult.mode.toUpperCase()} REPORT
              </span>
              <h3 className="mt-2 text-2xl font-extrabold">
                Score: {sessionResult.score}% ({sessionResult.correct_count}/{sessionResult.questions_answered} correct)
              </h3>
              <p className="mt-1 text-sm text-teal-100">{sessionResult.feedback}</p>
            </div>
            <button
              onClick={loadQuestions}
              className="rounded-xl bg-white px-4 py-2 text-xs font-bold text-[#101828]"
            >
              Start Fresh Set
            </button>
          </div>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Questions List */}
        <div className="space-y-4 lg:col-span-8">
          {questions.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center dark:border-slate-700 dark:bg-slate-900">
              <p className="text-sm font-bold">No questions match this filter</p>
              <p className="mt-1 text-xs text-slate-500">Try selecting "All Question Types" for {selectedCategory}.</p>
            </div>
          ) : (
            questions.map((q, idx) => {
              const chosen = answers[q.id];
              const showExp = mode === 'practice' ? revealed[q.id] : Boolean(sessionResult);
              return (
                <div
                  key={q.id}
                  className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card dark:border-slate-800 dark:bg-slate-900"
                >
                  <div className="mb-2 flex items-center justify-between">
                    <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-[11px] font-bold uppercase text-[#0D9488] dark:bg-teal-950 dark:text-[#22D3EE]">
                      Q{idx + 1} • {q.question_type}
                    </span>
                    <span className="text-[11px] capitalize text-slate-400">{q.difficulty}</span>
                  </div>

                  <p className="text-sm font-semibold text-[#101828] dark:text-white">{q.question_text}</p>

                  <div className="mt-3 space-y-2">
                    {q.options.map((opt, optIdx) => {
                      const isSelected = chosen === optIdx;
                      const isCorrect = optIdx === q.correct_option;
                      let style = 'border-slate-200 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800';
                      if (showExp) {
                        if (isCorrect) style = 'border-emerald-500 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300';
                        else if (isSelected) style = 'border-rose-400 bg-rose-50 text-rose-800 dark:bg-rose-950/50 dark:text-rose-300';
                      } else if (isSelected) {
                        style = 'border-[#0D9488] bg-teal-50 text-[#0D9488] dark:bg-teal-950/50 dark:text-[#22D3EE]';
                      }
                      return (
                        <button
                          key={optIdx}
                          type="button"
                          onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: optIdx }))}
                          className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-xs font-medium transition ${style}`}
                        >
                          <span>{opt}</span>
                          {showExp && isCorrect && <CheckCircle2 className="h-4 w-4 text-emerald-600" />}
                          {showExp && isSelected && !isCorrect && <XCircle className="h-4 w-4 text-rose-500" />}
                        </button>
                      );
                    })}
                  </div>

                  {mode === 'practice' && (
                    <div className="mt-3">
                      <button
                        type="button"
                        onClick={() => setRevealed((prev) => ({ ...prev, [q.id]: !prev[q.id] }))}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#0D9488] hover:underline"
                      >
                        <Eye className="h-3.5 w-3.5" /> {revealed[q.id] ? 'Hide Answer & Explanation' : 'Check Answer & Explanation'}
                      </button>
                    </div>
                  )}

                  {showExp && (
                    <div className="mt-3 rounded-xl bg-[#F8FAFC] p-3 text-xs dark:bg-slate-800">
                      <p className="font-semibold text-[#101828] dark:text-white">Explanation:</p>
                      <p className="mt-0.5 text-slate-600 dark:text-slate-300">{q.explanation}</p>
                      {q.sample_answer && (
                        <p className="mt-1.5 text-slate-600 dark:text-slate-300">
                          <strong className="text-[#0D9488]">Model Answer Tip:</strong> {q.sample_answer}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              );
            })
          )}

          {questions.length > 0 && (
            <div className="flex justify-end">
              <button
                onClick={handleSubmitSession}
                disabled={submitting}
                className="inline-flex items-center gap-2 rounded-xl bg-[#0D9488] px-6 py-3 text-sm font-semibold text-white hover:bg-[#0F766E]"
              >
                <Play className="h-4 w-4" />
                {submitting ? 'Scoring Session...' : `Finish & Score ${mode === 'mock' ? 'Mock Interview' : 'Practice Set'}`}
              </button>
            </div>
          )}
        </div>

        {/* Right Performance History */}
        <div className="lg:col-span-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card dark:border-slate-800 dark:bg-slate-900">
            <h3 className="flex items-center gap-2 text-sm font-bold text-[#101828] dark:text-white">
              <Sparkles className="h-4 w-4 text-[#0D9488]" /> Recent Performance Reports
            </h3>
            {history.length === 0 ? (
              <p className="mt-4 text-xs text-slate-500">Complete a practice set or mock interview to track progress.</p>
            ) : (
              <div className="mt-4 space-y-2.5">
                {history.slice(0, 6).map((h) => (
                  <div key={h.id} className="rounded-xl border border-slate-100 bg-[#F8FAFC] p-3 dark:border-slate-800 dark:bg-slate-800/60">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[#101828] dark:text-white">{h.category}</span>
                      <span className="rounded-full bg-teal-50 px-2 py-0.5 text-xs font-extrabold text-[#0D9488]">
                        {h.score}%
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] capitalize text-slate-500">
                      {h.mode} • {h.correct_count}/{h.questions_answered} correct
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};
