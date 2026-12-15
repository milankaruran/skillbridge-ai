import React, { useEffect, useState } from 'react';
import { Bookmark, Briefcase, CheckCircle2, Info, MapPin, Search, Sparkles, X } from 'lucide-react';
import { DashboardLayout } from '../../components/DashboardLayout';
import { apiRequest } from '../../services/api';

interface MatchedJob {
  id: number;
  company_name: string;
  title: string;
  required_skills: string[];
  education_requirement: string;
  experience_requirement: string;
  description: string;
  location: string;
  employment_type: string;
  salary_range: string;
  is_demo: boolean;
  match_score: number;
  matching_skills: string[];
  missing_skills: string[];
  why_recommended: string;
  recommended_action: string;
  breakdown: {
    skills: number;
    education: number;
    experience: number;
    projects: number;
    location: number;
  };
  application: {
    id: number;
    status: string;
    cover_note: string;
    applied_at: string;
  } | null;
}

export const JobsPage: React.FC = () => {
  const [jobs, setJobs] = useState<MatchedJob[]>([]);
  const [search, setSearch] = useState('');
  const [empType, setEmpType] = useState('all');
  const [viewTab, setViewTab] = useState<'all' | 'applications'>('all');
  const [applyTarget, setApplyTarget] = useState<MatchedJob | null>(null);
  const [coverNote, setCoverNote] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadJobs = async () => {
    const params = new URLSearchParams();
    if (search.trim()) params.set('search', search.trim());
    if (empType !== 'all') params.set('employment_type', empType);
    const res = await apiRequest<MatchedJob[]>(`/student/jobs?${params.toString()}`);
    setJobs(res);
  };

  useEffect(() => {
    loadJobs();
  }, [empType]);

  const handleSaveJob = async (job: MatchedJob) => {
    await apiRequest(`/student/jobs/${job.id}/apply`, {
      method: 'POST',
      body: JSON.stringify({ action: 'saved', cover_note: '' }),
    });
    await loadJobs();
  };

  const handleApply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!applyTarget) return;
    setSubmitting(true);
    try {
      await apiRequest(`/student/jobs/${applyTarget.id}/apply`, {
        method: 'POST',
        body: JSON.stringify({ action: 'applied', cover_note: coverNote }),
      });
      setApplyTarget(null);
      setCoverNote('');
      await loadJobs();
    } finally {
      setSubmitting(false);
    }
  };

  const displayed =
    viewTab === 'applications'
      ? jobs.filter((j) => j.application !== null)
      : jobs;

  return (
    <DashboardLayout
      title="Smart AI Job Matching"
      subtitle="Transparent 5-factor compatibility ranking across demonstration partner roles."
    >
      {/* Transparency Banner */}
      <div className="mb-5 flex items-start gap-2.5 rounded-2xl border border-cyan-200 bg-cyan-50/70 p-3.5 text-xs text-slate-700 dark:border-cyan-900 dark:bg-cyan-950/30 dark:text-slate-200">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#0D9488]" />
        <span>
          <strong>Prototype Transparency:</strong> Listed roles are demonstration opportunities. Compatibility is scored transparently as
          <strong> 50% Skills + 20% Education + 15% Experience + 10% Projects + 5% Location</strong>. Applications demonstrate workflow tracking and do not guarantee employment.
        </span>
      </div>

      {/* Controls */}
      <div className="mb-6 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="flex rounded-xl bg-white p-1 shadow-card dark:bg-slate-900">
          <button
            onClick={() => setViewTab('all')}
            className={`rounded-lg px-4 py-2 text-xs font-bold ${
              viewTab === 'all' ? 'bg-[#0D9488] text-white' : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            Recommended Jobs ({jobs.length})
          </button>
          <button
            onClick={() => setViewTab('applications')}
            className={`rounded-lg px-4 py-2 text-xs font-bold ${
              viewTab === 'applications' ? 'bg-[#0D9488] text-white' : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            Saved & Applied ({jobs.filter((j) => j.application).length})
          </button>
        </div>

        <div className="flex flex-wrap gap-2">
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && loadJobs()}
              placeholder="Search role, skill, company..."
              className="rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-xs outline-none focus:border-[#0D9488] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </div>
          <button
            onClick={loadJobs}
            className="rounded-xl bg-[#101828] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0D9488]"
          >
            Search
          </button>
          <select
            value={empType}
            onChange={(e) => setEmpType(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          >
            <option value="all">All Types</option>
            <option value="Full-Time">Full-Time</option>
            <option value="Internship">Internship</option>
          </select>
        </div>
      </div>

      {/* Job Cards */}
      {displayed.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center dark:border-slate-700 dark:bg-slate-900">
          <Briefcase className="mx-auto h-9 w-9 text-slate-400" />
          <p className="mt-3 text-sm font-bold">No matching opportunities found</p>
          <p className="mt-1 text-xs text-slate-500">Try clearing your search filter or applying to a role.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {displayed.map((job) => (
            <div
              key={job.id}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="flex flex-col justify-between gap-4 lg:flex-row">
                <div className="flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                      {job.employment_type}
                    </span>
                    {job.is_demo && (
                      <span className="rounded-md bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-700 dark:bg-amber-950 dark:text-amber-300">
                        Demo Opportunity
                      </span>
                    )}
                    {job.application && (
                      <span className="rounded-md bg-teal-50 px-2 py-0.5 text-[11px] font-bold capitalize text-[#0D9488] dark:bg-teal-950 dark:text-[#22D3EE]">
                        Status: {job.application.status}
                      </span>
                    )}
                  </div>

                  <h3 className="mt-2 text-lg font-bold text-[#101828] dark:text-white">{job.title}</h3>
                  <p className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span className="font-semibold text-slate-700 dark:text-slate-300">{job.company_name}</span>
                    <span>•</span>
                    <span className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5" /> {job.location}</span>
                    <span>•</span>
                    <span>{job.salary_range}</span>
                  </p>

                  <p className="mt-2.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">{job.description}</p>

                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {job.matching_skills.map((s) => (
                      <span key={s} className="rounded-md bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                        ✓ {s}
                      </span>
                    ))}
                    {job.missing_skills.map((s) => (
                      <span key={s} className="rounded-md bg-rose-50 px-2 py-0.5 text-[11px] font-semibold text-rose-700 dark:bg-rose-950 dark:text-rose-300">
                        Missing: {s}
                      </span>
                    ))}
                  </div>

                  <div className="mt-3 rounded-xl bg-[#F8FAFC] p-3 text-xs dark:bg-slate-800/70">
                    <p className="font-semibold text-[#101828] dark:text-white">
                      <Sparkles className="mr-1 inline h-3.5 w-3.5 text-[#0D9488]" />
                      Why Recommended: <span className="font-normal text-slate-600 dark:text-slate-300">{job.why_recommended}</span>
                    </p>
                    <p className="mt-1 font-semibold text-[#0D9488]">
                      Next Action: <span className="font-normal">{job.recommended_action}</span>
                    </p>
                  </div>
                </div>

                {/* Right Match Breakdown & Actions */}
                <div className="flex w-full flex-col justify-between rounded-xl border border-slate-100 bg-[#F8FAFC] p-4 dark:border-slate-800 dark:bg-slate-800/60 lg:w-64">
                  <div>
                    <div className="flex items-baseline justify-between">
                      <span className="text-xs font-bold uppercase text-slate-500">Match Score</span>
                      <span className="text-2xl font-extrabold text-[#0D9488] dark:text-[#22D3EE]">{job.match_score}%</span>
                    </div>
                    <div className="mt-2.5 space-y-1 text-[11px] text-slate-600 dark:text-slate-300">
                      <div className="flex justify-between"><span>Skills (50%)</span><strong>{job.breakdown.skills}/50</strong></div>
                      <div className="flex justify-between"><span>Education (20%)</span><strong>{job.breakdown.education}/20</strong></div>
                      <div className="flex justify-between"><span>Experience (15%)</span><strong>{job.breakdown.experience}/15</strong></div>
                      <div className="flex justify-between"><span>Projects (10%)</span><strong>{job.breakdown.projects}/10</strong></div>
                      <div className="flex justify-between"><span>Location (5%)</span><strong>{job.breakdown.location}/5</strong></div>
                    </div>
                  </div>

                  <div className="mt-4 flex gap-2">
                    {!job.application && (
                      <button
                        onClick={() => handleSaveJob(job)}
                        title="Save job"
                        className="rounded-xl border border-slate-200 bg-white p-2.5 text-slate-600 hover:text-[#0D9488] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                      >
                        <Bookmark className="h-4 w-4" />
                      </button>
                    )}
                    <button
                      onClick={() => {
                        setApplyTarget(job);
                        setCoverNote(job.application?.cover_note || '');
                      }}
                      disabled={Boolean(job.application && job.application.status !== 'saved')}
                      className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#0D9488] px-3 py-2.5 text-xs font-semibold text-white transition hover:bg-[#0F766E] disabled:opacity-60"
                    >
                      {job.application && job.application.status !== 'saved' ? (
                        <>
                          <CheckCircle2 className="h-4 w-4" /> {job.application.status.toUpperCase()}
                        </>
                      ) : (
                        'Apply (Demo)'
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Apply Modal */}
      {applyTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl dark:bg-slate-900">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
              <h3 className="text-base font-bold text-[#101828] dark:text-white">
                Apply to {applyTarget.title}
              </h3>
              <button onClick={() => setApplyTarget(null)} className="rounded-lg p-1 text-slate-400">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleApply} className="mt-4 space-y-3">
              <p className="text-xs text-slate-500">
                {applyTarget.company_name} • Compatibility: <strong>{applyTarget.match_score}%</strong>
              </p>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Short Cover Note (sent with your SkillBridge profile)
                </label>
                <textarea
                  rows={4}
                  required
                  value={coverNote}
                  onChange={(e) => setCoverNote(e.target.value)}
                  placeholder="Highlight relevant skills and projects..."
                  className="mt-1 w-full rounded-xl border border-slate-200 p-3 text-xs outline-none focus:border-[#0D9488] dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setApplyTarget(null)} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold">
                  Cancel
                </button>
                <button type="submit" disabled={submitting} className="rounded-xl bg-[#0D9488] px-4 py-2 text-xs font-semibold text-white">
                  {submitting ? 'Submitting...' : 'Submit Demo Application'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};
