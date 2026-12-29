import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Loader2,
  Plus,
  RefreshCw,
  Save,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { apiRequest } from '../services/api';

export interface AdminQuizQuestion {
  id?: string;
  question: string;
  options: string[];
  correct_option: number;
  explanation: string;
  timestamp_label?: string | null;
  timestamp_seconds?: number | null;
  category?: 'concept' | 'application' | 'understanding';
}

export interface AdminModuleQuizState {
  quiz_id?: number | null;
  status: string;
  content_source: string;
  generation_mode: string;
  question_count: number;
  passing_score: number;
  transcript: string;
  questions: AdminQuizQuestion[];
}

interface AdminModuleQuizEditorProps {
  courseId: number;
  moduleId: number;
  moduleTitle: string;
  reading: string;
  initialQuiz: AdminModuleQuizState;
  onUpdated: () => Promise<void>;
  onNotify: (msg: string) => void;
}

export const AdminModuleQuizEditor: React.FC<AdminModuleQuizEditorProps> = ({
  courseId,
  moduleId,
  moduleTitle,
  reading,
  initialQuiz,
  onUpdated,
  onNotify,
}) => {
  const [expanded, setExpanded] = useState(false);
  const [transcript, setTranscript] = useState(initialQuiz.transcript || '');
  const [moduleReading, setModuleReading] = useState(reading || '');
  const [questionCount, setQuestionCount] = useState<number>(
    Math.min(10, Math.max(5, initialQuiz.question_count || 5))
  );
  const [passingScore, setPassingScore] = useState<number>(initialQuiz.passing_score || 70);
  const [status, setStatus] = useState<string>(initialQuiz.status || 'needs_transcript');
  const [contentSource, setContentSource] = useState<string>(initialQuiz.content_source || 'none');
  const [generationMode, setGenerationMode] = useState<string>(
    initialQuiz.generation_mode || 'unavailable'
  );
  const [questions, setQuestions] = useState<AdminQuizQuestion[]>(initialQuiz.questions || []);
  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    setTranscript(initialQuiz.transcript || '');
    setModuleReading(reading || '');
    setQuestionCount(Math.min(10, Math.max(5, initialQuiz.question_count || 5)));
    setPassingScore(initialQuiz.passing_score || 70);
    setStatus(initialQuiz.status || 'needs_transcript');
    setContentSource(initialQuiz.content_source || 'none');
    setGenerationMode(initialQuiz.generation_mode || 'unavailable');
    setQuestions(initialQuiz.questions || []);
  }, [initialQuiz.status, initialQuiz.content_source, initialQuiz.transcript, initialQuiz.questions?.length, reading]);

  const handleGenerate = async () => {
    setGenerating(true);
    setErrorMsg('');
    try {
      const res = await apiRequest<any>(
        `/admin/courses/${courseId}/modules/${moduleId}/quiz/generate`,
        {
          method: 'POST',
          body: JSON.stringify({
            transcript,
            reading: moduleReading,
            question_count: questionCount,
            passing_score: passingScore,
            force_regenerate: true,
            fetch_captions: true,
          }),
        }
      );
      setQuestions(res.questions || []);
      setTranscript(res.transcript || transcript);
      setStatus(res.status || 'approved');
      setContentSource(res.content_source || 'uploaded_transcript');
      setGenerationMode(res.generation_mode || 'content_analyzer');
      onNotify(`${moduleTitle}: ${res.message || 'Quiz regenerated.'}`);
      await onUpdated();
    } catch (err: any) {
      setStatus('needs_transcript');
      setErrorMsg(
        err?.message ||
          'Unable to generate quiz without captions or transcript. Paste a transcript or add questions manually below.'
      );
    } finally {
      setGenerating(false);
    }
  };

  const handleSaveQuiz = async (approveFlag = false) => {
    setSaving(true);
    setErrorMsg('');
    try {
      const nextStatus = approveFlag ? 'approved' : status;
      const res = await apiRequest<any>(`/admin/courses/${courseId}/modules/${moduleId}/quiz`, {
        method: 'PUT',
        body: JSON.stringify({
          transcript,
          reading: moduleReading,
          question_count: questionCount,
          passing_score: passingScore,
          status: nextStatus,
          questions: questions.length > 0 ? questions : undefined,
        }),
      });
      setQuestions(res.questions || questions);
      setStatus(res.status || nextStatus);
      setContentSource(res.content_source || contentSource);
      setGenerationMode(res.generation_mode || generationMode);
      onNotify(
        approveFlag
          ? `${moduleTitle}: Quiz approved & saved!`
          : `${moduleTitle}: Transcript & quiz settings saved!`
      );
      await onUpdated();
    } catch (err: any) {
      setErrorMsg(err?.message || 'Unable to save module quiz.');
    } finally {
      setSaving(false);
    }
  };

  const handleAddManualQuestion = () => {
    if (questions.length >= 10) return;
    setQuestions([
      ...questions,
      {
        id: `q${questions.length + 1}`,
        question: '',
        options: ['', '', '', ''],
        correct_option: 0,
        explanation: '',
        timestamp_label: '',
        category: 'concept',
      },
    ]);
  };

  const updateQuestion = (idx: number, patch: Partial<AdminQuizQuestion>) => {
    const next = [...questions];
    next[idx] = { ...next[idx], ...patch };
    setQuestions(next);
  };

  return (
    <div className="mt-2 rounded-xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900">
      <button
        type="button"
        onClick={() => setExpanded(!expanded)}
        className="flex w-full flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 text-left text-xs"
      >
        <div className="flex flex-wrap items-center gap-2">
          <Sparkles className="h-3.5 w-3.5 text-[#0D9488]" />
          <span className="font-bold text-[#101828] dark:text-white">
            Transcript & AI Quiz Manager ({questions.length} Qs • Pass {passingScore}%)
          </span>
          <span
            className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
              status === 'approved'
                ? 'bg-emerald-100 text-emerald-700'
                : status === 'needs_transcript'
                ? 'bg-amber-100 text-amber-700'
                : 'bg-slate-100 text-slate-600'
            }`}
          >
            {status.replace('_', ' ')}
          </span>
          <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-500 dark:bg-slate-800 dark:text-slate-300">
            {contentSource} • {generationMode}
          </span>
        </div>
        {expanded ? <ChevronUp className="h-4 w-4 text-slate-400" /> : <ChevronDown className="h-4 w-4 text-slate-400" />}
      </button>

      {expanded && (
        <div className="space-y-4 border-t border-slate-100 p-4 dark:border-slate-800">
          {errorMsg && (
            <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {status === 'needs_transcript' && !errorMsg && (
            <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                No verified video captions or transcript loaded for the current video. Paste a timestamped transcript below and click <strong>Regenerate AI Quiz</strong>, or add questions manually.
              </span>
            </div>
          )}

          <div className="grid gap-3 md:grid-cols-2">
            <div>
              <label className="block text-[11px] font-semibold text-slate-500">
                Video Transcript (Optional `[MM:SS]` timestamps supported)
              </label>
              <textarea
                rows={4}
                value={transcript}
                onChange={(e) => setTranscript(e.target.value)}
                placeholder="[01:15] Explain core topic...&#10;[03:40] Practical example..."
                className="mt-1 w-full rounded-xl border border-slate-200 p-2.5 text-xs dark:border-slate-700 dark:bg-slate-800"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-500">
                Module Reading / Lesson Material
              </label>
              <textarea
                rows={4}
                value={moduleReading}
                onChange={(e) => setModuleReading(e.target.value)}
                placeholder="Structured lesson notes..."
                className="mt-1 w-full rounded-xl border border-slate-200 p-2.5 text-xs dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-end justify-between gap-3 rounded-xl bg-[#F8FAFC] p-3 dark:bg-slate-800/60">
            <div className="flex flex-wrap items-center gap-3">
              <div>
                <label className="block text-[10px] font-semibold text-slate-500">Questions (5–10)</label>
                <input
                  type="number"
                  min={5}
                  max={10}
                  value={questionCount}
                  onChange={(e) => setQuestionCount(Math.min(10, Math.max(5, Number(e.target.value) || 5)))}
                  className="mt-1 w-20 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold dark:border-slate-700 dark:bg-slate-900"
                />
              </div>

              <div>
                <label className="block text-[10px] font-semibold text-slate-500">Passing Score (%)</label>
                <input
                  type="number"
                  min={10}
                  max={100}
                  value={passingScore}
                  onChange={(e) => setPassingScore(Math.min(100, Math.max(10, Number(e.target.value) || 70)))}
                  className="mt-1 w-24 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold dark:border-slate-700 dark:bg-slate-900"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={generating}
                onClick={handleGenerate}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#101828] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0D9488] disabled:opacity-60"
              >
                {generating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}
                {generating ? 'Generating...' : 'Generate / Regenerate AI Quiz'}
              </button>

              <button
                type="button"
                disabled={saving}
                onClick={() => handleSaveQuiz(false)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200"
              >
                <Save className="h-3.5 w-3.5" /> Save Draft
              </button>

              <button
                type="button"
                disabled={saving || questions.length === 0}
                onClick={() => handleSaveQuiz(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#0D9488] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0F766E] disabled:opacity-60"
              >
                <CheckCircle2 className="h-3.5 w-3.5" /> Approve & Save
              </button>
            </div>
          </div>

          {/* Review / Edit Questions + Manual Fallback */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold text-[#101828] dark:text-white">
                Questions ({questions.length})
              </p>
              <button
                type="button"
                onClick={handleAddManualQuestion}
                disabled={questions.length >= 10}
                className="inline-flex items-center gap-1 rounded-lg border border-[#0D9488] px-2.5 py-1 text-[11px] font-semibold text-[#0D9488] hover:bg-teal-50 disabled:opacity-50"
              >
                <Plus className="h-3 w-3" /> Add Manual Question
              </button>
            </div>

            {questions.map((q, qIdx) => (
              <div
                key={q.id || qIdx}
                className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/70 p-3 dark:border-slate-700 dark:bg-slate-800/40"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-[#0D9488]">Question {qIdx + 1}</span>
                  <div className="flex items-center gap-2">
                    <select
                      value={q.category || 'concept'}
                      onChange={(e) => updateQuestion(qIdx, { category: e.target.value as any })}
                      className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] dark:border-slate-700 dark:bg-slate-900"
                    >
                      <option value="concept">Concept</option>
                      <option value="application">Application</option>
                      <option value="understanding">Understanding</option>
                    </select>
                    <input
                      value={q.timestamp_label || ''}
                      onChange={(e) => updateQuestion(qIdx, { timestamp_label: e.target.value })}
                      placeholder="MM:SS"
                      className="w-20 rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] dark:border-slate-700 dark:bg-slate-900"
                    />
                    <button
                      type="button"
                      onClick={() => setQuestions(questions.filter((_, i) => i !== qIdx))}
                      className="rounded p-1 text-rose-500 hover:bg-rose-50"
                      title="Remove question"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <input
                  value={q.question}
                  onChange={(e) => updateQuestion(qIdx, { question: e.target.value })}
                  placeholder="Question text..."
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900"
                />

                <div className="grid gap-1.5 sm:grid-cols-2">
                  {(q.options || ['', '', '', '']).map((opt, optIdx) => (
                    <input
                      key={optIdx}
                      value={opt}
                      onChange={(e) => {
                        const nextOpts = [...(q.options || ['', '', '', ''])];
                        nextOpts[optIdx] = e.target.value;
                        updateQuestion(qIdx, { options: nextOpts });
                      }}
                      placeholder={`Option ${optIdx + 1}`}
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] dark:border-slate-700 dark:bg-slate-900"
                    />
                  ))}
                </div>

                <div className="grid gap-2 sm:grid-cols-12">
                  <div className="sm:col-span-4">
                    <label className="block text-[10px] font-semibold text-slate-500">Correct Option</label>
                    <select
                      value={q.correct_option}
                      onChange={(e) => updateQuestion(qIdx, { correct_option: Number(e.target.value) })}
                      className="mt-0.5 w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-[11px] dark:border-slate-700 dark:bg-slate-900"
                    >
                      <option value={0}>Option 1</option>
                      <option value={1}>Option 2</option>
                      <option value={2}>Option 3</option>
                      <option value={3}>Option 4</option>
                    </select>
                  </div>
                  <div className="sm:col-span-8">
                    <label className="block text-[10px] font-semibold text-slate-500">Answer Explanation</label>
                    <input
                      value={q.explanation}
                      onChange={(e) => updateQuestion(qIdx, { explanation: e.target.value })}
                      placeholder="Concise explanation grounded in video/lesson..."
                      className="mt-0.5 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] dark:border-slate-700 dark:bg-slate-900"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
