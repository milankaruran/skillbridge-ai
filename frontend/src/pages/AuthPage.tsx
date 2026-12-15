import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowRight, Building2, GraduationCap, Server, ShieldCheck, Sparkles } from 'lucide-react';
import { Logo } from '../components/Logo';
import { getHomePathForRole, useAuth } from '../context/AuthContext';
import { getApiBaseUrl, isCapacitorNative, setApiBaseUrl } from '../services/api';

export const AuthPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const initialMode = searchParams.get('mode') === 'register' ? 'register' : 'login';
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [role, setRole] = useState<'student' | 'employer'>('student');
  const [companyName, setCompanyName] = useState('');
  const [education, setEducation] = useState('B.Tech Computer Science');
  const [preferredRole, setPreferredRole] = useState('Junior Full-Stack Developer');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [showServerConfig, setShowServerConfig] = useState(false);
  const [serverUrl, setServerUrl] = useState(() => getApiBaseUrl());
  const [serverSaved, setServerSaved] = useState(false);

  const { login, register } = useAuth();
  const navigate = useNavigate();

  const demoAccounts = [
    { label: 'Student Demo', email: 'student@skillbridge.ai', pass: 'Student@123', icon: GraduationCap, desc: 'Aarav Sharma • Assessments, Projects, Jobs' },
    { label: 'Employer Demo', email: 'employer@skillbridge.ai', pass: 'Employer@123', icon: Building2, desc: 'NovaStack Labs • Post Jobs & Review Talent' },
    { label: 'Admin Demo', email: 'admin@skillbridge.ai', pass: 'Admin@123', icon: ShieldCheck, desc: 'Platform Analytics, Reviews & Support' },
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (mode === 'login') {
        const u = await login(email, password);
        navigate(getHomePathForRole(u.role));
      } else {
        if (fullName.trim().length < 2) {
          throw new Error('Please enter your full name.');
        }
        if (password.length < 6) {
          throw new Error('Password must be at least 6 characters.');
        }
        const u = await register({
          full_name: fullName,
          email,
          password,
          role,
          company_name: role === 'employer' ? companyName : undefined,
          education: role === 'student' ? education : undefined,
          preferred_job_role: role === 'student' ? preferredRole : undefined,
        });
        navigate(getHomePathForRole(u.role));
      }
    } catch (err: any) {
      setError(err?.message || 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const quickLogin = async (demoEmail: string, demoPass: string) => {
    setMode('login');
    setEmail(demoEmail);
    setPassword(demoPass);
    setError('');
    setSubmitting(true);
    try {
      const u = await login(demoEmail, demoPass);
      navigate(getHomePathForRole(u.role));
    } catch (err: any) {
      setError(err?.message || 'Demo login failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAFC] dark:bg-[#090D16] lg:flex-row">
      {/* Left Brand + Demo Credentials Panel */}
      <div className="flex flex-col justify-between bg-[#101828] p-8 text-white lg:w-[44%] lg:p-12">
        <div>
          <Link to="/">
            <Logo darkText={false} />
          </Link>
          <div className="mt-10">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-[#22D3EE]">
              <Sparkles className="h-3.5 w-3.5" /> Interactive Startup Prototype
            </span>
            <h1 className="mt-4 text-3xl font-extrabold leading-tight sm:text-4xl">
              From Skill Assessment to Career Opportunities.
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-slate-300">
              Sign in as a Student, Employer, or Administrator to test every workflow with persistent SQLite data.
            </p>
          </div>

          <div className="mt-8 space-y-3">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
              One-Click Demo Credentials
            </p>
            {demoAccounts.map((acc) => {
              const Icon = acc.icon;
              return (
                <button
                  key={acc.email}
                  type="button"
                  onClick={() => quickLogin(acc.email, acc.pass)}
                  className="flex w-full items-center justify-between rounded-2xl border border-white/10 bg-white/5 p-3.5 text-left transition hover:border-[#22D3EE]/60 hover:bg-white/10"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0D9488]/25 text-[#22D3EE]">
                      <Icon className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-white">{acc.label}</p>
                      <p className="text-xs text-slate-300">{acc.email} / {acc.pass}</p>
                      <p className="text-[11px] text-slate-400">{acc.desc}</p>
                    </div>
                  </div>
                  <ArrowRight className="h-4 w-4 text-[#22D3EE]" />
                </button>
              );
            })}
          </div>
        </div>

        <p className="mt-8 text-xs text-slate-400">
          © 2026 SkillBridge AI • Secure bcrypt + JWT role-based authentication.
        </p>
      </div>

      {/* Right Form */}
      <div className="flex flex-1 items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-7 shadow-soft dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-6 flex rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => { setMode('login'); setError(''); }}
              className={`flex-1 rounded-lg py-2 text-sm font-semibold transition ${
                mode === 'login' ? 'bg-white text-[#101828] shadow-sm dark:bg-slate-700 dark:text-white' : 'text-slate-500'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => { setMode('register'); setError(''); }}
              className={`flex-1 rounded-lg py-2 text-sm font-semibold transition ${
                mode === 'register' ? 'bg-white text-[#101828] shadow-sm dark:bg-slate-700 dark:text-white' : 'text-slate-500'
              }`}
            >
              Create Account
            </button>
          </div>

          <h2 className="text-xl font-bold text-[#101828] dark:text-white">
            {mode === 'login' ? 'Welcome back' : 'Start your SkillBridge journey'}
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {mode === 'login'
              ? 'Enter your credentials or click a demo account on the left.'
              : 'Register as a Student or Employer.'}
          </p>

          {error && (
            <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            {mode === 'register' && (
              <>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">Account Role</label>
                  <div className="mt-1.5 grid grid-cols-2 gap-2.5">
                    {(['student', 'employer'] as const).map((r) => (
                      <button
                        key={r}
                        type="button"
                        onClick={() => setRole(r)}
                        className={`rounded-xl border px-3 py-2 text-xs font-semibold capitalize transition ${
                          role === r
                            ? 'border-[#0D9488] bg-teal-50 text-[#0D9488] dark:bg-teal-950/50 dark:text-[#22D3EE]'
                            : 'border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300'
                        }`}
                      >
                        {r}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">Full Name</label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g., Riya Deshmukh"
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#0D9488] dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>

                {role === 'employer' ? (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">Company Name</label>
                    <input
                      type="text"
                      required
                      value={companyName}
                      onChange={(e) => setCompanyName(e.target.value)}
                      placeholder="e.g., Horizon Tech"
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#0D9488] dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    />
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">Education</label>
                      <input
                        type="text"
                        value={education}
                        onChange={(e) => setEducation(e.target.value)}
                        className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-[#0D9488] dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">Target Role</label>
                      <input
                        type="text"
                        value={preferredRole}
                        onChange={(e) => setPreferredRole(e.target.value)}
                        className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-[#0D9488] dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                      />
                    </div>
                  </div>
                )}
              </>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">Email Address</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#0D9488] dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">Password</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#0D9488] dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#0D9488] px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#0F766E] disabled:opacity-60"
            >
              {submitting ? 'Please wait...' : mode === 'login' ? 'Sign In' : 'Create Account'}
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          <div className="mt-5 border-t border-slate-100 pt-4 dark:border-slate-800">
            <button
              type="button"
              onClick={() => {
                setShowServerConfig((v) => !v);
                setServerSaved(false);
              }}
              className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-500 hover:text-[#0D9488] dark:text-slate-400"
            >
              <Server className="h-3.5 w-3.5" />
              {isCapacitorNative() && !localStorage.getItem('sb_api_url')
                ? 'Mode: Standalone Mobile (Tap to connect remote server)'
                : `Backend API Endpoint (${getApiBaseUrl()})`}
            </button>

            {showServerConfig && (
              <div className="mt-2.5 space-y-2 rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  For mobile APK testing: use your deployed HTTPS URL, <code className="font-mono">http://10.0.2.2:8001/api</code> (Android Emulator), or your PC&apos;s Wi-Fi IP.
                </p>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={serverUrl}
                    onChange={(e) => {
                      setServerUrl(e.target.value);
                      setServerSaved(false);
                    }}
                    placeholder="https://your-api.example.com/api"
                    className="flex-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-[#0D9488] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setApiBaseUrl(serverUrl);
                      setServerSaved(true);
                    }}
                    className="rounded-lg bg-[#0D9488] px-3 py-1.5 text-xs font-semibold text-white"
                  >
                    Save
                  </button>
                </div>
                {serverSaved && (
                  <p className="text-[11px] font-medium text-emerald-600">API endpoint updated.</p>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
