import React, { useEffect, useState } from 'react';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { ShieldCheck } from 'lucide-react';
import { DashboardLayout } from '../../components/DashboardLayout';
import { Navbar } from '../../components/Navbar';
import { useAuth } from '../../context/AuthContext';
import { apiRequest } from '../../services/api';

export const CareerSuccessPage: React.FC = () => {
  const { user } = useAuth();
  const [data, setData] = useState<any>(null);

  useEffect(() => {
    apiRequest('/public/career-success').then(setData).catch(() => {});
  }, []);

  const Content = () =>
    !data ? (
      <div className="h-64 animate-pulse rounded-2xl bg-slate-200 dark:bg-slate-800" />
    ) : (
      <div className="space-y-6">
        {/* Transparency Notice */}
        <div className="flex items-start gap-3 rounded-2xl border border-teal-200 bg-teal-50/70 p-4 text-xs text-slate-700 dark:border-teal-900 dark:bg-teal-950/40 dark:text-slate-200">
          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#0D9488]" />
          <div>
            <p className="font-bold text-[#101828] dark:text-white">Transparent Career Outcome Reporting</p>
            <p className="mt-1 leading-relaxed">{data.transparency_notice}</p>
          </div>
        </div>

        {/* Summary KPI Grid */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-card dark:border-slate-800 dark:bg-slate-900">
            <p className="text-xs text-slate-500">Students Enrolled</p>
            <p className="mt-1 text-2xl font-extrabold">{data.totals.students_enrolled}</p>
            <p className="mt-1 text-[11px] text-slate-500">
              {data.totals.actual_registered_students} live • {data.totals.sample_demo_students} demo
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-card dark:border-slate-800 dark:bg-slate-900">
            <p className="text-xs text-slate-500">Courses & Projects Completed</p>
            <p className="mt-1 text-2xl font-extrabold">
              {data.totals.courses_completed} / {data.totals.projects_completed}
            </p>
            <p className="mt-1 text-[11px] text-slate-500">Courses / Practical Projects</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-card dark:border-slate-800 dark:bg-slate-900">
            <p className="text-xs text-slate-500">Internship & Job Applications</p>
            <p className="mt-1 text-2xl font-extrabold">
              {data.totals.internship_applications} / {data.totals.job_applications}
            </p>
            <p className="mt-1 text-[11px] text-slate-500">Internships / Full-Time Apps</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-card dark:border-slate-800 dark:bg-slate-900">
            <p className="text-xs text-slate-500">Demo Offers Recorded</p>
            <p className="mt-1 text-2xl font-extrabold text-[#0D9488]">{data.totals.verified_demo_outcomes}</p>
            <p className="mt-1 text-[11px] text-slate-500">
              Real offers: {data.totals.verified_real_outcomes} • Interview stage: {data.totals.interview_progress_count}
            </p>
          </div>
        </div>

        {/* Comparison Chart */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card dark:border-slate-800 dark:bg-slate-900">
          <h3 className="text-sm font-bold text-[#101828] dark:text-white">
            Live Registered Users vs. Sample Demonstration Records
          </h3>
          <div className="mt-4 h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.record_breakdown}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="category" interval={0} tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend />
                <Bar dataKey="actual_registered" name="Actual Registered Users" fill="#0D9488" radius={[4, 4, 0, 0]} />
                <Bar dataKey="sample_demo" name="Sample Demo Records" fill="#94A3B8" radius={[4, 4, 0, 0]} />
                <Bar dataKey="verified_outcomes" name="Verified Demo Outcomes" fill="#22D3EE" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Outcome Audit Table */}
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-card dark:border-slate-800 dark:bg-slate-900">
          <div className="border-b border-slate-100 p-4 dark:border-slate-800">
            <h3 className="text-sm font-bold">Outcome & Interview Pipeline Audit</h3>
          </div>
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 dark:bg-slate-800">
              <tr>
                <th className="p-3.5">Candidate</th>
                <th className="p-3.5">Role</th>
                <th className="p-3.5">Company</th>
                <th className="p-3.5">Pipeline Status</th>
                <th className="p-3.5">Record Classification</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {data.outcome_records.map((r: any) => (
                <tr key={r.id}>
                  <td className="p-3.5 font-semibold">{r.candidate}</td>
                  <td className="p-3.5">{r.role}</td>
                  <td className="p-3.5">{r.company}</td>
                  <td className="p-3.5 capitalize font-bold text-[#0D9488]">{r.status}</td>
                  <td className="p-3.5">
                    <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[10px] font-bold text-amber-700">
                      {r.record_type}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );

  if (user) {
    return (
      <DashboardLayout
        title="Transparent Career Success Dashboard"
        subtitle="Distinguishing actual live registrations, demonstration records, and verified outcomes."
      >
        <Content />
      </DashboardLayout>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#090D16]">
      <Navbar />
      <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="mb-6">
          <h1 className="text-3xl font-extrabold text-[#101828] dark:text-white">
            Transparent Career Success Dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Clear visibility into prototype demonstration data versus live registered platform activity.
          </p>
        </div>
        <Content />
      </main>
    </div>
  );
};
