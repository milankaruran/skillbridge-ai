import React, { useEffect, useState } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Award, Briefcase, CheckCircle2, ClipboardCheck, FolderGit2, TrendingUp } from 'lucide-react';
import { DashboardLayout } from '../../components/DashboardLayout';
import { apiRequest } from '../../services/api';

export const CareerProgressPage: React.FC = () => {
  const [dash, setDash] = useState<any>(null);
  const [apps, setApps] = useState<any[]>([]);
  const [interviews, setInterviews] = useState<any[]>([]);

  useEffect(() => {
    Promise.all([
      apiRequest('/student/dashboard'),
      apiRequest('/student/applications'),
      apiRequest('/student/interview/history'),
    ]).then(([d, a, i]) => {
      setDash(d);
      setApps(a);
      setInterviews(i);
    });
  }, []);

  if (!dash) {
    return (
      <DashboardLayout title="Career Progress" subtitle="Loading your analytics...">
        <div className="h-64 animate-pulse rounded-2xl bg-slate-200 dark:bg-slate-800" />
      </DashboardLayout>
    );
  }

  const progressBars = [
    { metric: 'Profile', value: dash.profile_completion },
    { metric: 'Assessment', value: dash.latest_assessment?.overall_score || 0 },
    { metric: 'Learning', value: dash.learning_progress },
    { metric: 'Readiness', value: dash.career_readiness_score },
  ];

  return (
    <DashboardLayout
      title="Career Progress & Readiness Analytics"
      subtitle="Holistic view of your learning velocity, project portfolio, interviews, and applications."
    >
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <ClipboardCheck className="h-5 w-5 text-[#0D9488]" />
          <p className="mt-2 text-2xl font-extrabold">{dash.latest_assessment?.overall_score ?? '—'}%</p>
          <p className="text-xs text-slate-500">Latest Skill Assessment</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <FolderGit2 className="h-5 w-5 text-indigo-500" />
          <p className="mt-2 text-2xl font-extrabold">{dash.projects_completed}</p>
          <p className="text-xs text-slate-500">Completed Projects ({dash.projects_in_progress} active)</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <Award className="h-5 w-5 text-amber-500" />
          <p className="mt-2 text-2xl font-extrabold">{interviews.length}</p>
          <p className="text-xs text-slate-500">Interview Practice Sessions</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <Briefcase className="h-5 w-5 text-emerald-500" />
          <p className="mt-2 text-2xl font-extrabold">{apps.length}</p>
          <p className="text-xs text-slate-500">Saved & Applied Jobs</p>
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 lg:col-span-6">
          <h3 className="flex items-center gap-2 text-sm font-bold text-[#101828] dark:text-white">
            <TrendingUp className="h-4 w-4 text-[#0D9488]" /> Readiness Milestones (%)
          </h3>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={progressBars}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="metric" tick={{ fontSize: 12 }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="value" fill="#0D9488" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 lg:col-span-6">
          <h3 className="text-sm font-bold text-[#101828] dark:text-white">Application Status Tracker</h3>
          {apps.length === 0 ? (
            <p className="mt-4 text-xs text-slate-500">You have not saved or applied to any jobs yet.</p>
          ) : (
            <div className="mt-4 space-y-2.5">
              {apps.map((a) => (
                <div key={a.id} className="flex items-center justify-between rounded-xl bg-[#F8FAFC] p-3 text-xs dark:bg-slate-800">
                  <div>
                    <p className="font-bold text-[#101828] dark:text-white">{a.job_title}</p>
                    <p className="text-slate-500">{a.company_name} • {a.match_score}% Match</p>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 px-2.5 py-0.5 font-bold capitalize text-[#0D9488]">
                    <CheckCircle2 className="h-3 w-3" /> {a.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
};
