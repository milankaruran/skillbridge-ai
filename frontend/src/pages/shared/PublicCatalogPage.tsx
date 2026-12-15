import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Clock, MapPin, Star } from 'lucide-react';
import { Navbar } from '../../components/Navbar';
import { apiRequest } from '../../services/api';

export const PublicCatalogPage: React.FC<{ mode: 'courses' | 'jobs' }> = ({ mode }) => {
  const [items, setItems] = useState<any[]>([]);

  useEffect(() => {
    apiRequest<any[]>(mode === 'courses' ? '/public/courses' : '/public/jobs')
      .then(setItems)
      .catch(() => {});
  }, [mode]);

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#090D16]">
      <Navbar />
      <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <span className="text-xs font-bold uppercase tracking-widest text-[#0D9488]">
              {mode === 'courses' ? 'Affordable Learning Hub' : 'Smart Career Hub (Demo Opportunities)'}
            </span>
            <h1 className="mt-1 text-3xl font-extrabold text-[#101828] dark:text-white">
              {mode === 'courses' ? 'Explore Courses & Free Tracks' : 'Explore Demo Job & Internship Listings'}
            </h1>
          </div>
          <Link
            to="/auth?mode=login"
            className="rounded-xl bg-[#0D9488] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0F766E]"
          >
            Sign In to {mode === 'courses' ? 'Enroll' : 'See Your Match Score'}
          </Link>
        </div>

        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {items.map((item) =>
            mode === 'courses' ? (
              <div key={item.id} className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-card dark:border-slate-800 dark:bg-slate-900">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold dark:bg-slate-800">{item.category}</span>
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-extrabold ${item.is_free ? 'bg-emerald-100 text-emerald-700' : 'bg-teal-50 text-[#0D9488]'}`}>
                      {item.is_free ? 'FREE' : `₹${item.price}`}
                    </span>
                  </div>
                  <h3 className="mt-3 text-base font-bold">{item.title}</h3>
                  <p className="mt-1 text-xs text-slate-500">{item.instructor} • {item.level} • <Clock className="inline h-3 w-3" /> {item.duration}</p>
                  <p className="mt-2 text-xs text-slate-600 dark:text-slate-400">{item.description}</p>
                </div>
                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs dark:border-slate-800">
                  <span className="inline-flex items-center gap-1 font-semibold text-amber-500"><Star className="h-3.5 w-3.5 fill-amber-400" /> {item.rating}</span>
                  <Link to="/auth?mode=login" className="font-semibold text-[#0D9488] hover:underline">Enroll →</Link>
                </div>
              </div>
            ) : (
              <div key={item.id} className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-card dark:border-slate-800 dark:bg-slate-900">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-bold dark:bg-slate-800">{item.employment_type}</span>
                    <span className="rounded-md bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-700">Demo Role</span>
                  </div>
                  <h3 className="mt-3 text-base font-bold">{item.title}</h3>
                  <p className="mt-1 text-xs text-slate-500">{item.company_name} • <MapPin className="inline h-3 w-3" /> {item.location}</p>
                  <p className="mt-2 text-xs text-slate-600 dark:text-slate-400">{item.description}</p>
                  <div className="mt-3 flex flex-wrap gap-1">
                    {(item.required_skills || []).map((s: string) => (
                      <span key={s} className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-semibold dark:bg-slate-800">{s}</span>
                    ))}
                  </div>
                </div>
                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs dark:border-slate-800">
                  <span className="text-slate-500">{item.salary_range}</span>
                  <Link to="/auth?mode=login" className="font-semibold text-[#0D9488] hover:underline">Check Match →</Link>
                </div>
              </div>
            )
          )}
        </div>
      </main>
    </div>
  );
};
