import React, { useEffect, useState } from 'react';
import { Briefcase, Building2, ExternalLink, Plus, Search, Users, X } from 'lucide-react';
import { DashboardLayout } from '../../components/DashboardLayout';
import { apiRequest } from '../../services/api';

export const EmployerDashboard: React.FC = () => {
  const [dash, setDash] = useState<any>(null);
  const [candidates, setCandidates] = useState<any[]>([]);
  const [applications, setApplications] = useState<any[]>([]);
  const [tab, setTab] = useState<'jobs' | 'candidates' | 'applications'>('jobs');
  const [skillQuery, setSkillQuery] = useState('');

  const [jobModalOpen, setJobModalOpen] = useState(false);
  const [companyModalOpen, setCompanyModalOpen] = useState(false);

  const [jobForm, setJobForm] = useState({
    title: '',
    required_skills: 'Python, React, SQL',
    education_requirement: "Bachelor's in CS or related field",
    experience_requirement: '0-1 years / Fresher',
    location: 'Remote',
    employment_type: 'Full-Time',
    salary_range: '₹5 - 7 LPA (Demo)',
    description: '',
  });

  const [companyForm, setCompanyForm] = useState({
    company_name: '',
    industry: '',
    company_size: '',
    location: '',
    website: '',
    description: '',
  });

  const loadAll = async () => {
    const [d, c, a] = await Promise.all([
      apiRequest('/employer/dashboard'),
      apiRequest(`/employer/candidates${skillQuery ? `?skill=${encodeURIComponent(skillQuery)}` : ''}`),
      apiRequest('/employer/applications'),
    ]);
    setDash(d);
    setCandidates(c);
    setApplications(a);
    setCompanyForm({
      company_name: d.company.company_name || '',
      industry: d.company.industry || '',
      company_size: d.company.company_size || '',
      location: d.company.location || '',
      website: d.company.website || '',
      description: d.company.description || '',
    });
  };

  useEffect(() => {
    loadAll();
  }, []);

  const searchCandidates = async () => {
    const res = await apiRequest(`/employer/candidates${skillQuery ? `?skill=${encodeURIComponent(skillQuery)}` : ''}`);
    setCandidates(res);
  };

  const handlePostJob = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiRequest('/employer/jobs', {
      method: 'POST',
      body: JSON.stringify({
        ...jobForm,
        required_skills: jobForm.required_skills.split(',').map((s) => s.trim()).filter(Boolean),
      }),
    });
    setJobModalOpen(false);
    setJobForm({ ...jobForm, title: '', description: '' });
    await loadAll();
  };

  const handleUpdateCompany = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiRequest('/employer/company', {
      method: 'PUT',
      body: JSON.stringify(companyForm),
    });
    setCompanyModalOpen(false);
    await loadAll();
  };

  const handleToggleJob = async (jobId: number) => {
    await apiRequest(`/employer/jobs/${jobId}/toggle`, { method: 'PATCH' });
    await loadAll();
  };

  const handleAppStatus = async (appId: number, status: string) => {
    await apiRequest(`/employer/applications/${appId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    await loadAll();
  };

  if (!dash) {
    return (
      <DashboardLayout title="Employer Dashboard" subtitle="Loading company workspace...">
        <div className="h-64 animate-pulse rounded-2xl bg-slate-200 dark:bg-slate-800" />
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout
      title={dash.company.company_name}
      subtitle={`${dash.company.industry} • ${dash.company.location}`}
    >
      {/* Top Bar + KPIs */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-card dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#101828] text-white">
            <Building2 className="h-6 w-6 text-[#22D3EE]" />
          </div>
          <div>
            <h2 className="text-base font-bold text-[#101828] dark:text-white">{dash.company.company_name}</h2>
            <p className="text-xs text-slate-500">{dash.company.description || 'Sample demonstration employer profile'}</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setCompanyModalOpen(true)}
            className="rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold hover:bg-slate-50 dark:border-slate-700"
          >
            Edit Company Profile
          </button>
          <button
            onClick={() => setJobModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0D9488] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F766E]"
          >
            <Plus className="h-4 w-4" /> Post Opportunity
          </button>
        </div>
      </div>

      <div className="mb-6 grid gap-4 sm:grid-cols-4">
        {[
          { label: 'Total Job Posts', val: dash.stats.total_jobs },
          { label: 'Active Listings', val: dash.stats.active_jobs },
          { label: 'Applications Received', val: dash.stats.total_applications },
          { label: 'Shortlisted / Offers', val: dash.stats.shortlisted },
        ].map((k) => (
          <div key={k.label} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-card dark:border-slate-800 dark:bg-slate-900">
            <p className="text-xs text-slate-500">{k.label}</p>
            <p className="mt-1 text-2xl font-extrabold text-[#101828] dark:text-white">{k.val}</p>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="mb-5 flex flex-wrap gap-2">
        {(
          [
            ['jobs', `Posted Opportunities (${dash.jobs.length})`, Briefcase],
            ['applications', `Applications (${applications.length})`, Users],
            ['candidates', `Talent Directory (${candidates.length})`, Search],
          ] as const
        ).map(([key, label, Icon]) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
              tab === key
                ? 'bg-[#0D9488] text-white'
                : 'border border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
            }`}
          >
            <Icon className="h-3.5 w-3.5" /> {label}
          </button>
        ))}
      </div>

      {/* TAB 1: JOBS */}
      {tab === 'jobs' && (
        <div className="space-y-3">
          {dash.jobs.map((j: any) => (
            <div key={j.id} className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-card dark:border-slate-800 dark:bg-slate-900 sm:flex-row sm:items-center">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-base font-bold text-[#101828] dark:text-white">{j.title}</h3>
                  <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${j.is_active ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
                    {j.is_active ? 'Active' : 'Paused'}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  {j.location} • {j.employment_type} • {j.salary_range} • {j.applicant_count} applicant(s)
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {j.required_skills.map((s: string) => (
                    <span key={s} className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium dark:bg-slate-800">
                      {s}
                    </span>
                  ))}
                </div>
              </div>
              <button
                onClick={() => handleToggleJob(j.id)}
                className="rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold hover:bg-slate-50 dark:border-slate-700"
              >
                {j.is_active ? 'Pause Listing' : 'Activate Listing'}
              </button>
            </div>
          ))}
        </div>
      )}

      {/* TAB 2: APPLICATIONS */}
      {tab === 'applications' && (
        <div className="space-y-3">
          {applications.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-xs text-slate-500 dark:border-slate-700 dark:bg-slate-900">
              No candidate applications yet.
            </div>
          ) : (
            applications.map((a) => (
              <div key={a.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card dark:border-slate-800 dark:bg-slate-900">
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="text-base font-bold text-[#101828] dark:text-white">{a.student_name}</h4>
                      <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-extrabold text-[#0D9488]">
                        {a.match_score}% Match
                      </span>
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold capitalize dark:bg-slate-800">
                        {a.status}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-500">Applied for: <strong>{a.job_title}</strong> • {a.education}</p>
                    {a.cover_note && <p className="mt-2 text-xs italic text-slate-600 dark:text-slate-300">"{a.cover_note}"</p>}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {(['shortlisted', 'interview', 'offered', 'rejected'] as const).map((st) => (
                      <button
                        key={st}
                        onClick={() => handleAppStatus(a.id, st)}
                        className={`rounded-lg px-2.5 py-1.5 text-[11px] font-semibold capitalize transition ${
                          a.status === st
                            ? 'bg-[#0D9488] text-white'
                            : 'border border-slate-200 hover:bg-slate-50 dark:border-slate-700'
                        }`}
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* TAB 3: CANDIDATE SEARCH */}
      {tab === 'candidates' && (
        <div>
          <div className="mb-4 flex gap-2">
            <input
              value={skillQuery}
              onChange={(e) => setSkillQuery(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && searchCandidates()}
              placeholder="Filter students by skill or role (e.g. Python, React, Data)..."
              className="w-full max-w-md rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs outline-none focus:border-[#0D9488] dark:border-slate-700 dark:bg-slate-900"
            />
            <button onClick={searchCandidates} className="rounded-xl bg-[#0D9488] px-4 py-2 text-xs font-semibold text-white">
              Filter
            </button>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            {candidates.map((c) => (
              <div key={c.student_id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card dark:border-slate-800 dark:bg-slate-900">
                <div className="flex items-start justify-between">
                  <div>
                    <h4 className="text-base font-bold text-[#101828] dark:text-white">{c.full_name}</h4>
                    <p className="text-xs text-slate-500">{c.education} • {c.preferred_job_role}</p>
                  </div>
                  <span className="rounded-full bg-teal-50 px-2.5 py-1 text-xs font-extrabold text-[#0D9488]">
                    {c.career_readiness_score}% Ready
                  </span>
                </div>
                <div className="mt-3 flex flex-wrap gap-1">
                  {c.technical_skills.map((s: string) => (
                    <span key={s} className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium dark:bg-slate-800">
                      {s}
                    </span>
                  ))}
                </div>
                {c.portfolio.length > 0 && (
                  <div className="mt-3 border-t border-slate-100 pt-2.5 dark:border-slate-800">
                    <p className="text-[11px] font-bold uppercase text-slate-400">Student Portfolio</p>
                    {c.portfolio.map((p: any, idx: number) => (
                      <div key={idx} className="mt-1 flex items-center justify-between text-xs">
                        <span className="font-medium">{p.project_title} ({p.progress_percent}%)</span>
                        {p.repo_url && (
                          <a href={p.repo_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[#0D9488] hover:underline">
                            Repo <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Post Job Modal */}
      {jobModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl dark:bg-slate-900">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
              <h3 className="text-lg font-bold">Post New Job Opportunity</h3>
              <button onClick={() => setJobModalOpen(false)}><X className="h-5 w-5 text-slate-400" /></button>
            </div>
            <form onSubmit={handlePostJob} className="mt-4 space-y-3">
              <input required placeholder="Job Title" value={jobForm.title} onChange={(e) => setJobForm({ ...jobForm, title: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800" />
              <input required placeholder="Required Skills (comma-separated)" value={jobForm.required_skills} onChange={(e) => setJobForm({ ...jobForm, required_skills: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800" />
              <div className="grid grid-cols-2 gap-2.5">
                <input placeholder="Location" value={jobForm.location} onChange={(e) => setJobForm({ ...jobForm, location: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800" />
                <select value={jobForm.employment_type} onChange={(e) => setJobForm({ ...jobForm, employment_type: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800">
                  <option>Full-Time</option>
                  <option>Internship</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <input placeholder="Education Requirement" value={jobForm.education_requirement} onChange={(e) => setJobForm({ ...jobForm, education_requirement: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800" />
                <input placeholder="Salary / Stipend" value={jobForm.salary_range} onChange={(e) => setJobForm({ ...jobForm, salary_range: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800" />
              </div>
              <textarea required rows={3} placeholder="Role description..." value={jobForm.description} onChange={(e) => setJobForm({ ...jobForm, description: e.target.value })} className="w-full rounded-xl border border-slate-200 p-3 text-xs dark:border-slate-700 dark:bg-slate-800" />
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setJobModalOpen(false)} className="rounded-xl border px-4 py-2 text-xs font-semibold">Cancel</button>
                <button type="submit" className="rounded-xl bg-[#0D9488] px-4 py-2 text-xs font-semibold text-white">Publish Job</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Company Profile Modal */}
      {companyModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl dark:bg-slate-900">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
              <h3 className="text-lg font-bold">Edit Company Profile</h3>
              <button onClick={() => setCompanyModalOpen(false)}><X className="h-5 w-5 text-slate-400" /></button>
            </div>
            <form onSubmit={handleUpdateCompany} className="mt-4 space-y-3">
              <input required value={companyForm.company_name} onChange={(e) => setCompanyForm({ ...companyForm, company_name: e.target.value })} placeholder="Company Name" className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800" />
              <input value={companyForm.industry} onChange={(e) => setCompanyForm({ ...companyForm, industry: e.target.value })} placeholder="Industry" className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800" />
              <input value={companyForm.location} onChange={(e) => setCompanyForm({ ...companyForm, location: e.target.value })} placeholder="Location" className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800" />
              <textarea rows={3} value={companyForm.description} onChange={(e) => setCompanyForm({ ...companyForm, description: e.target.value })} placeholder="Company description" className="w-full rounded-xl border border-slate-200 p-3 text-xs dark:border-slate-700 dark:bg-slate-800" />
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setCompanyModalOpen(false)} className="rounded-xl border px-4 py-2 text-xs font-semibold">Cancel</button>
                <button type="submit" className="rounded-xl bg-[#0D9488] px-4 py-2 text-xs font-semibold text-white">Save Profile</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};
