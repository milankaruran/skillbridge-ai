import React, { useEffect, useState } from 'react';
import { CheckCircle2, Clock, ExternalLink, FolderGit2, Sparkles, Upload, X } from 'lucide-react';
import { DashboardLayout } from '../../components/DashboardLayout';
import { apiRequest } from '../../services/api';

interface ProjectItem {
  id: number;
  title: string;
  level: 'beginner' | 'intermediate' | 'advanced';
  category: string;
  description: string;
  required_skills: string[];
  estimated_duration: string;
  learning_objectives: string[];
  steps: string[];
  is_recommended: boolean;
  submission: {
    id: number;
    status: string;
    progress_percent: number;
    completed_steps: number[];
    repo_url: string;
    live_url: string;
    notes: string;
    file_name: string | null;
    admin_feedback: string | null;
    submitted_at: string | null;
  } | null;
}

export const ProjectsPage: React.FC = () => {
  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [levelFilter, setLevelFilter] = useState<string>('all');
  const [tab, setTab] = useState<'catalog' | 'portfolio'>('catalog');
  const [activeProject, setActiveProject] = useState<ProjectItem | null>(null);

  const [completedSteps, setCompletedSteps] = useState<number[]>([]);
  const [repoUrl, setRepoUrl] = useState('');
  const [liveUrl, setLiveUrl] = useState('');
  const [notes, setNotes] = useState('');
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  const loadProjects = async () => {
    const res = await apiRequest<ProjectItem[]>('/student/projects');
    setProjects(res);
    if (activeProject) {
      const updated = res.find((p) => p.id === activeProject.id) || null;
      setActiveProject(updated);
    }
  };

  useEffect(() => {
    loadProjects();
  }, []);

  const openWorkspace = async (p: ProjectItem) => {
    if (!p.submission) {
      await apiRequest(`/student/projects/${p.id}/start`, { method: 'POST' });
      await loadProjects();
    }
    setActiveProject(p);
    setCompletedSteps(p.submission?.completed_steps || []);
    setRepoUrl(p.submission?.repo_url || '');
    setLiveUrl(p.submission?.live_url || '');
    setNotes(p.submission?.notes || '');
    setMessage('');
  };

  const toggleStep = (idx: number) => {
    setCompletedSteps((prev) =>
      prev.includes(idx) ? prev.filter((x) => x !== idx) : [...prev, idx]
    );
  };

  const handleSaveProgress = async (submitFinal: boolean) => {
    if (!activeProject) return;
    setSaving(true);
    setMessage('');
    try {
      await apiRequest(`/student/projects/${activeProject.id}/progress`, {
        method: 'PUT',
        body: JSON.stringify({
          completed_steps: completedSteps,
          repo_url: repoUrl,
          live_url: liveUrl,
          notes,
          submit: submitFinal,
        }),
      });
      await loadProjects();
      setMessage(submitFinal ? 'Project submitted to your portfolio!' : 'Progress saved.');
    } catch (err: any) {
      setMessage(err?.message || 'Error saving progress.');
    } finally {
      setSaving(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!activeProject || !e.target.files?.[0]) return;
    setUploading(true);
    setMessage('');
    try {
      const formData = new FormData();
      formData.append('file', e.target.files[0]);
      const res = await apiRequest<{ file_name: string }>(`/student/projects/${activeProject.id}/upload`, {
        method: 'POST',
        body: formData,
      });
      await loadProjects();
      setMessage(`Uploaded deliverable: ${res.file_name}`);
    } catch (err: any) {
      setMessage(err?.message || 'Upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const filtered = projects.filter((p) => (levelFilter === 'all' ? true : p.level === levelFilter));
  const portfolioItems = projects.filter((p) => p.submission !== null);

  return (
    <DashboardLayout
      title="Practical Project Recommendation Hub"
      subtitle="Build real Beginner, Intermediate, and Advanced projects to grow your verified portfolio."
    >
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex rounded-xl bg-white p-1 shadow-card dark:bg-slate-900">
          <button
            onClick={() => setTab('catalog')}
            className={`rounded-lg px-4 py-2 text-xs font-bold transition ${
              tab === 'catalog' ? 'bg-[#0D9488] text-white' : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            All Projects ({projects.length})
          </button>
          <button
            onClick={() => setTab('portfolio')}
            className={`rounded-lg px-4 py-2 text-xs font-bold transition ${
              tab === 'portfolio' ? 'bg-[#0D9488] text-white' : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            My Digital Portfolio ({portfolioItems.length})
          </button>
        </div>

        {tab === 'catalog' && (
          <div className="flex flex-wrap gap-2">
            {(['all', 'beginner', 'intermediate', 'advanced'] as const).map((lvl) => (
              <button
                key={lvl}
                onClick={() => setLevelFilter(lvl)}
                className={`rounded-xl px-3.5 py-2 text-xs font-semibold capitalize transition ${
                  levelFilter === lvl
                    ? 'bg-[#101828] text-white dark:bg-[#0D9488]'
                    : 'border border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                }`}
              >
                {lvl}
              </button>
            ))}
          </div>
        )}
      </div>

      {tab === 'catalog' ? (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((p) => (
            <div
              key={p.id}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-card dark:border-slate-800 dark:bg-slate-900"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase ${
                      p.level === 'beginner'
                        ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                        : p.level === 'intermediate'
                        ? 'bg-sky-50 text-sky-700 dark:bg-sky-950 dark:text-sky-300'
                        : 'bg-purple-50 text-purple-700 dark:bg-purple-950 dark:text-purple-300'
                    }`}
                  >
                    {p.level}
                  </span>
                  {p.is_recommended && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 px-2.5 py-0.5 text-[11px] font-semibold text-[#0D9488] dark:bg-teal-950 dark:text-[#22D3EE]">
                      <Sparkles className="h-3 w-3" /> Recommended
                    </span>
                  )}
                </div>

                <h3 className="mt-3 text-base font-bold text-[#101828] dark:text-white">{p.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">{p.description}</p>

                <div className="mt-3 flex items-center gap-2 text-xs text-slate-500">
                  <Clock className="h-3.5 w-3.5" /> {p.estimated_duration} • {p.category}
                </div>

                <div className="mt-3 flex flex-wrap gap-1.5">
                  {p.required_skills.map((s) => (
                    <span key={s} className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                      {s}
                    </span>
                  ))}
                </div>
              </div>

              <div className="mt-5 border-t border-slate-100 pt-4 dark:border-slate-800">
                {p.submission && (
                  <div className="mb-3">
                    <div className="flex justify-between text-[11px] font-semibold">
                      <span className="capitalize text-[#0D9488]">{p.submission.status.replace('_', ' ')}</span>
                      <span>{p.submission.progress_percent}%</span>
                    </div>
                    <div className="mt-1 h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800">
                      <div className="h-1.5 rounded-full bg-[#0D9488]" style={{ width: `${p.submission.progress_percent}%` }} />
                    </div>
                  </div>
                )}

                <button
                  onClick={() => openWorkspace(p)}
                  className="w-full rounded-xl bg-[#101828] py-2.5 text-xs font-semibold text-white transition hover:bg-[#0D9488] dark:bg-[#0D9488] dark:hover:bg-[#0F766E]"
                >
                  {p.submission ? 'Open Project Workspace' : 'Start Project'}
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : portfolioItems.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center dark:border-slate-700 dark:bg-slate-900">
          <FolderGit2 className="mx-auto h-10 w-10 text-slate-400" />
          <h3 className="mt-3 text-base font-bold">Your Digital Portfolio is Empty</h3>
          <p className="mt-1 text-xs text-slate-500">Start any project from the catalog to build verifiable proof of skill.</p>
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {portfolioItems.map((p) => (
            <div key={p.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-start justify-between">
                <div>
                  <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-[11px] font-bold uppercase text-[#0D9488]">
                    {p.submission?.status}
                  </span>
                  <h3 className="mt-2 text-lg font-bold text-[#101828] dark:text-white">{p.title}</h3>
                  <p className="text-xs text-slate-500 capitalize">{p.level} • {p.category}</p>
                </div>
                <span className="text-lg font-extrabold text-[#0D9488]">{p.submission?.progress_percent}%</span>
              </div>
              {p.submission?.notes && <p className="mt-3 text-xs text-slate-600 dark:text-slate-300">{p.submission.notes}</p>}
              {p.submission?.admin_feedback && (
                <div className="mt-3 rounded-xl bg-emerald-50 p-3 text-xs text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200">
                  <strong>Mentor Feedback:</strong> {p.submission.admin_feedback}
                </div>
              )}
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                <div className="flex gap-3 text-xs">
                  {p.submission?.repo_url && (
                    <a href={p.submission.repo_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-semibold text-[#0D9488] hover:underline">
                      Repo <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                  {p.submission?.file_name && (
                    <span className="text-slate-500">File: {p.submission.file_name}</span>
                  )}
                </div>
                <button onClick={() => openWorkspace(p)} className="text-xs font-semibold text-[#0D9488] hover:underline">
                  Update / Edit
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Project Workspace Modal */}
      {activeProject && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl dark:bg-slate-900">
            <div className="flex items-start justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
              <div>
                <span className="text-xs font-bold uppercase text-[#0D9488]">{activeProject.level} project</span>
                <h3 className="text-xl font-bold text-[#101828] dark:text-white">{activeProject.title}</h3>
              </div>
              <button onClick={() => setActiveProject(null)} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100">
                <X className="h-5 w-5" />
              </button>
            </div>

            {message && (
              <div className="mt-3 rounded-xl bg-teal-50 px-3.5 py-2 text-xs font-semibold text-[#0D9488]">
                {message}
              </div>
            )}

            <div className="mt-4 space-y-4">
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">Learning Objectives</h4>
                <ul className="mt-1.5 list-disc pl-5 text-xs text-slate-600 dark:text-slate-300">
                  {activeProject.learning_objectives.map((obj) => (
                    <li key={obj}>{obj}</li>
                  ))}
                </ul>
              </div>

              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Step-by-Step Tasks ({Math.round((completedSteps.length / Math.max(activeProject.steps.length, 1)) * 100)}% Complete)
                </h4>
                <div className="mt-2 space-y-2">
                  {activeProject.steps.map((st, idx) => {
                    const checked = completedSteps.includes(idx);
                    return (
                      <label
                        key={idx}
                        className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3 text-xs transition ${
                          checked ? 'border-[#0D9488] bg-teal-50/50 dark:bg-teal-950/40' : 'border-slate-200 dark:border-slate-700'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleStep(idx)}
                          className="h-4 w-4 accent-[#0D9488]"
                        />
                        <span className={checked ? 'font-semibold text-[#0D9488]' : ''}>{st}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300">GitHub / Repository URL</label>
                  <input
                    value={repoUrl}
                    onChange={(e) => setRepoUrl(e.target.value)}
                    placeholder="https://github.com/..."
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300">Live Demo URL (optional)</label>
                  <input
                    value={liveUrl}
                    onChange={(e) => setLiveUrl(e.target.value)}
                    placeholder="https://..."
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300">Implementation Notes</label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Summarize what you built and key technical decisions..."
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>

              <div className="rounded-xl border border-dashed border-slate-300 p-3.5 dark:border-slate-700">
                <label className="flex cursor-pointer items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-2 font-semibold text-slate-700 dark:text-slate-200">
                    <Upload className="h-4 w-4 text-[#0D9488]" />
                    {uploading
                      ? 'Uploading file...'
                      : activeProject.submission?.file_name
                      ? `Uploaded: ${activeProject.submission.file_name} (click to replace)`
                      : 'Upload Project Deliverable (.zip, .pdf, .png, .py, .md, max 5MB)'}
                  </span>
                  <input type="file" onChange={handleFileUpload} className="hidden" />
                </label>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap justify-end gap-2.5 border-t border-slate-100 pt-4 dark:border-slate-800">
              <button
                onClick={() => handleSaveProgress(false)}
                disabled={saving}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold hover:bg-slate-50 dark:border-slate-700"
              >
                Save Progress
              </button>
              <button
                onClick={() => handleSaveProgress(true)}
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#0D9488] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F766E]"
              >
                <CheckCircle2 className="h-4 w-4" /> Submit Completed Project
              </button>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};
