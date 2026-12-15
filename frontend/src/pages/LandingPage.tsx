import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Award,
  BookOpen,
  Briefcase,
  CheckCircle2,
  ClipboardCheck,
  Code2,
  Compass,
  FileText,
  FolderGit2,
  Github,
  Linkedin,
  Mail,
  MessageSquare,
  ShieldCheck,
  Sparkles,
  Target,
  TrendingUp,
  Twitter,
  Users,
  X,
} from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { Logo } from '../components/Logo';

export const LandingPage: React.FC = () => {
  const [modalDoc, setModalDoc] = useState<'privacy' | 'terms' | 'contact' | null>(null);

  const problems = [
    {
      title: 'Lack of Industry-Ready Skills',
      desc: 'Traditional syllabi lag behind modern engineering stacks, leaving graduates unsure which skills employers test.',
    },
    {
      title: 'Expensive Training Programmes',
      desc: 'High-priced bootcamps lock out talented students who need affordable, structured guidance.',
    },
    {
      title: 'Limited Practical Experience',
      desc: 'Theory without real builds fails technical screening—students need verifiable portfolio projects.',
    },
    {
      title: 'Difficulty Finding Relevant Jobs',
      desc: 'Generic job boards offer zero transparency on why a role fits or which skills are missing.',
    },
    {
      title: 'Lack of Career Guidance',
      desc: 'Without personalized skill gap analysis and interview coaching, applications remain guesswork.',
    },
  ];

  const pillars = [
    {
      num: '01',
      title: 'AI Learning Hub',
      icon: BookOpen,
      color: 'from-[#0D9488] to-[#14B8A6]',
      desc: 'Diagnostic skill assessments identify exact gaps and pair free & affordable courses to your target role.',
      bullets: ['6-category AI Skill Assessment', 'Free foundational & low-cost advanced tracks', 'Quizzes & demo completion certificates'],
    },
    {
      num: '02',
      title: 'Practical Experience Hub',
      icon: FolderGit2,
      color: 'from-[#101828] to-[#1E293B]',
      desc: 'Guided Beginner, Intermediate, and Advanced projects turn concepts into a shareable digital portfolio.',
      bullets: ['12 industry-aligned project blueprints', 'Step-by-step milestone tracking & uploads', 'Mentor review & feedback loop'],
    },
    {
      num: '03',
      title: 'Smart Career Hub',
      icon: Briefcase,
      color: 'from-[#0284C7] to-[#22D3EE]',
      desc: 'Transparent 5-factor job matching, AI Resume Builder, and mock interview prep accelerate placement readiness.',
      bullets: ['50% Skills / 20% Edu / 15% Exp / 10% Proj / 5% Loc', 'ATS-ready Resume Builder + PDF export', 'Technical, HR & Coding interview simulations'],
    },
  ];

  const processSteps = [
    { label: 'Register', icon: Users },
    { label: 'Assess Skills', icon: ClipboardCheck },
    { label: 'Learn', icon: BookOpen },
    { label: 'Build Projects', icon: Code2 },
    { label: 'Find Jobs', icon: Briefcase },
    { label: 'Prepare for Interviews', icon: MessageSquare },
  ];

  const features = [
    { title: 'AI Skill Assessment', desc: 'Profile intake + 18-question diagnostic across Programming, Web, DB, Communication, Problem Solving & Logic.', icon: ClipboardCheck },
    { title: 'Practical Project Hub', desc: 'Personalized Beginner to Advanced builds with checklists, file uploads, and portfolio history.', icon: FolderGit2 },
    { title: 'Smart AI Job Matching', desc: 'Explainable compatibility scores showing matching skills, missing skills, and next best action.', icon: Target },
    { title: 'AI Resume Builder', desc: '3 templates, live quality audit, keyword suggestions, editable sections, and instant PDF download.', icon: FileText },
    { title: 'Interview Preparation', desc: 'Python, Java, Web, SQL, DSA & Communication drills plus timed mock interview scoring.', icon: MessageSquare },
    { title: 'Transparent Outcomes', desc: 'Clear separation between live registered users, sample demo records, and verified outcomes.', icon: ShieldCheck },
  ];

  const demoStats = [
    { label: 'Sample Learners Profiled (Demo)', value: '10+', note: 'Illustrative prototype dataset' },
    { label: 'Practical Project Blueprints', value: '12', note: '4 Beginner • 4 Interm • 4 Adv' },
    { label: 'Demo Partner Opportunities', value: '15', note: 'Across 5 sample companies' },
    { label: 'Transparent Match Factors', value: '5', note: 'Weighted explainable scoring' },
  ];

  const testimonials = [
    {
      name: 'Aarav S. (Fictional Demo Student)',
      role: '3rd Year B.Tech CSE • Demo Persona',
      quote: 'The skill assessment showed I was missing React and API integration for junior web roles—and immediately queued the exact project to bridge it.',
    },
    {
      name: 'Ananya I. (Fictional Demo Student)',
      role: 'Final Year AI & DS • Demo Persona',
      quote: 'Importing my completed Machine Learning Prediction project directly into the AI Resume Builder lifted my ATS quality score to 90%.',
    },
    {
      name: 'Vikramaditya S. (Fictional Demo Employer)',
      role: 'Engineering Lead, NovaStack Labs (Demo)',
      quote: 'Reviewing verified student project portfolios alongside transparent skill match scores makes early-career screening dramatically faster.',
    },
  ];

  return (
    <div id="top" className="min-h-screen bg-[#F8FAFC] text-[#1E293B] dark:bg-[#090D16] dark:text-slate-100">
      <Navbar />

      {/* HERO SECTION */}
      <section className="relative overflow-hidden border-b border-slate-200/70 bg-gradient-to-b from-white via-[#F8FAFC] to-[#F1F5F9] py-16 dark:border-slate-800 dark:from-[#090D16] dark:via-[#0F172A] dark:to-[#090D16] sm:py-24">
        <div className="pointer-events-none absolute -top-24 right-0 h-96 w-96 rounded-full bg-[#22D3EE]/15 blur-3xl" />
        <div className="pointer-events-none absolute bottom-0 left-0 h-80 w-80 rounded-full bg-[#0D9488]/10 blur-3xl" />

        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="lg:col-span-6"
          >
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-teal-200 bg-teal-50/90 px-3.5 py-1.5 text-xs font-semibold text-[#0D9488] dark:border-teal-800 dark:bg-teal-950/60 dark:text-[#22D3EE]">
              <Sparkles className="h-3.5 w-3.5" />
              Learn Skills. Build Experience. Get Hired.
            </div>
            <h1 className="text-4xl font-extrabold tracking-tight text-[#101828] dark:text-white sm:text-5xl lg:text-[54px] lg:leading-[1.1]">
              Your Skills Deserve the{' '}
              <span className="bg-gradient-to-r from-[#0D9488] to-[#22D3EE] bg-clip-text text-transparent">
                Right Opportunity.
              </span>
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600 dark:text-slate-300 sm:text-lg">
              Learn smarter, gain real-world experience and connect with the right career opportunities using
              AI-powered career development.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <Link
                to="/auth?mode=register"
                className="inline-flex items-center gap-2 rounded-xl bg-[#0D9488] px-6 py-3.5 text-sm font-semibold text-white shadow-soft transition hover:bg-[#0F766E]"
              >
                Start Your Journey <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href="#features"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-6 py-3.5 text-sm font-semibold text-[#101828] transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:hover:bg-slate-800"
              >
                Explore Features
              </a>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-6 text-xs font-medium text-slate-500 dark:text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-[#0D9488]" /> Free & Affordable Learning
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-[#0D9488]" /> Explainable AI Job Matching
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-[#0D9488]" /> Interactive Demo Ready
              </span>
            </div>
          </motion.div>

          {/* Interactive SaaS Dashboard Preview Visual */}
          <motion.div
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="lg:col-span-6"
          >
            <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xl dark:border-slate-800 dark:bg-[#111827]">
              <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-rose-400" />
                  <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                  <span className="ml-2 text-xs font-semibold text-slate-500">
                    SkillBridge AI • Career Intelligence Preview (Demo)
                  </span>
                </div>
                <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-[11px] font-semibold text-[#0D9488] dark:bg-teal-950 dark:text-[#22D3EE]">
                  Live Prototype
                </span>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="rounded-xl bg-[#F8FAFC] p-3.5 dark:bg-slate-800/70">
                  <p className="text-[11px] font-medium text-slate-500">Career Readiness</p>
                  <p className="mt-1 text-2xl font-bold text-[#101828] dark:text-white">74%</p>
                  <div className="mt-2 h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-700">
                    <div className="h-1.5 w-[74%] rounded-full bg-[#0D9488]" />
                  </div>
                </div>
                <div className="rounded-xl bg-[#F8FAFC] p-3.5 dark:bg-slate-800/70">
                  <p className="text-[11px] font-medium text-slate-500">Top Job Fit</p>
                  <p className="mt-1 text-2xl font-bold text-[#0D9488] dark:text-[#22D3EE]">85%</p>
                  <p className="mt-1 text-[11px] text-slate-500">Junior Web Dev</p>
                </div>
                <div className="rounded-xl bg-[#F8FAFC] p-3.5 dark:bg-slate-800/70">
                  <p className="text-[11px] font-medium text-slate-500">Resume Audit</p>
                  <p className="mt-1 text-2xl font-bold text-[#101828] dark:text-white">86/100</p>
                  <p className="mt-1 text-[11px] text-emerald-600">ATS Strong</p>
                </div>
              </div>

              <div className="mt-4 rounded-xl border border-slate-100 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-900/60">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#0D9488]">
                      AI Skill Gap Insight
                    </p>
                    <p className="mt-1 text-sm font-semibold text-[#101828] dark:text-white">
                      Junior Web Developer — 85% Compatibility (Demo)
                    </p>
                  </div>
                  <TrendingUp className="h-5 w-5 text-[#0D9488]" />
                </div>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {['HTML', 'CSS', 'JavaScript'].map((s) => (
                    <span
                      key={s}
                      className="rounded-md bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                    >
                      ✓ {s}
                    </span>
                  ))}
                  {['React', 'API Integration'].map((s) => (
                    <span
                      key={s}
                      className="rounded-md bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800 dark:bg-amber-950 dark:text-amber-300"
                    >
                      + Learn {s}
                    </span>
                  ))}
                </div>
                <p className="mt-2.5 text-xs text-slate-600 dark:text-slate-400">
                  Recommended Action: Complete the React intermediate project to unlock 92%+ match tier.
                </p>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* PROBLEM SECTION */}
      <section id="about" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <span className="text-xs font-bold uppercase tracking-widest text-[#0D9488]">The Career Gap</span>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-[#101828] dark:text-white sm:text-4xl">
            Why Students Struggle Between Graduation & Employment
          </h2>
          <p className="mt-3 text-slate-600 dark:text-slate-400">
            SkillBridge AI unifies assessment, affordable learning, hands-on projects, and transparent job matching in one place.
          </p>
        </div>

        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-5">
          {problems.map((prob, idx) => (
            <div
              key={prob.title}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card transition hover:-translate-y-0.5 hover:shadow-soft dark:border-slate-800 dark:bg-slate-900"
            >
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-rose-50 text-xs font-bold text-rose-600 dark:bg-rose-950/60 dark:text-rose-300">
                0{idx + 1}
              </span>
              <h3 className="mt-3 text-sm font-bold text-[#101828] dark:text-white">{prob.title}</h3>
              <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">{prob.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* THREE MAIN PILLARS */}
      <section className="border-y border-slate-200/80 bg-white py-16 dark:border-slate-800 dark:bg-[#0F172A]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <span className="text-xs font-bold uppercase tracking-widest text-[#0D9488]">Our Solutions</span>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-[#101828] dark:text-white sm:text-4xl">
              Three Integrated Career Pillars
            </h2>
          </div>

          <div className="mt-12 grid gap-6 lg:grid-cols-3">
            {pillars.map((pillar) => {
              const Icon = pillar.icon;
              return (
                <div
                  key={pillar.title}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-[#F8FAFC] p-6 shadow-card dark:border-slate-800 dark:bg-slate-900"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <div className={`inline-flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br ${pillar.color} text-white`}>
                        <Icon className="h-5 w-5" />
                      </div>
                      <span className="text-2xl font-extrabold text-slate-200 dark:text-slate-700">{pillar.num}</span>
                    </div>
                    <h3 className="mt-5 text-xl font-bold text-[#101828] dark:text-white">{pillar.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">{pillar.desc}</p>
                    <ul className="mt-5 space-y-2">
                      {pillar.bullets.map((b) => (
                        <li key={b} className="flex items-start gap-2 text-xs font-medium text-slate-700 dark:text-slate-300">
                          <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0D9488]" />
                          <span>{b}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section id="how-it-works" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <span className="text-xs font-bold uppercase tracking-widest text-[#0D9488]">End-to-End Journey</span>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-[#101828] dark:text-white sm:text-4xl">
            How SkillBridge AI Works
          </h2>
        </div>

        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
          {processSteps.map((st, idx) => {
            const Icon = st.icon;
            return (
              <div
                key={st.label}
                className="relative flex flex-col items-center rounded-2xl border border-slate-200 bg-white p-5 text-center shadow-card dark:border-slate-800 dark:bg-slate-900"
              >
                <span className="mb-3 rounded-full bg-teal-50 px-2.5 py-0.5 text-[11px] font-bold text-[#0D9488] dark:bg-teal-950 dark:text-[#22D3EE]">
                  Step {idx + 1}
                </span>
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#101828] text-white dark:bg-[#0D9488]">
                  <Icon className="h-5 w-5" />
                </div>
                <p className="mt-3 text-sm font-bold text-[#101828] dark:text-white">{st.label}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* PLATFORM FEATURES */}
      <section id="features" className="border-t border-slate-200/80 bg-white py-16 dark:border-slate-800 dark:bg-[#0F172A]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-[#0D9488]">Platform Capabilities</span>
              <h2 className="mt-2 text-3xl font-bold tracking-tight text-[#101828] dark:text-white">
                Built as a Working Full-Stack Product
              </h2>
            </div>
            <Link
              to="/auth?mode=login"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0D9488] hover:underline"
            >
              Try with Demo Credentials <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((f) => {
              const Icon = f.icon;
              return (
                <div
                  key={f.title}
                  className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-6 transition hover:border-[#0D9488]/50 dark:border-slate-800 dark:bg-slate-900"
                >
                  <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-[#0D9488] dark:bg-teal-950 dark:text-[#22D3EE]">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-base font-bold text-[#101828] dark:text-white">{f.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">{f.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ILLUSTRATIVE DEMO STATISTICS */}
      <section className="bg-[#101828] py-14 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-8 flex flex-col items-start justify-between gap-2 sm:flex-row sm:items-center">
            <div>
              <span className="rounded-full bg-[#22D3EE]/15 px-3 py-1 text-xs font-semibold text-[#22D3EE]">
                Illustrative Prototype Metrics (Demo Dataset)
              </span>
              <h2 className="mt-2 text-2xl font-bold">Seeded Prototype Scope & Transparency</h2>
            </div>
            <Link to="/career-success" className="text-sm font-semibold text-[#22D3EE] hover:underline">
              Inspect Live Transparency Dashboard →
            </Link>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {demoStats.map((st) => (
              <div key={st.label} className="rounded-2xl border border-white/10 bg-white/5 p-5">
                <p className="text-3xl font-extrabold text-[#22D3EE]">{st.value}</p>
                <p className="mt-1 text-sm font-semibold text-white">{st.label}</p>
                <p className="mt-1 text-xs text-slate-400">{st.note}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FICTIONAL DEMO TESTIMONIALS */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <span className="rounded-full bg-slate-200/80 px-3 py-1 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
            Fictional Demo Testimonials • Illustrative Personas
          </span>
          <h2 className="mt-3 text-3xl font-bold text-[#101828] dark:text-white">
            Designed for Students, Educators & Employers
          </h2>
        </div>
        <div className="mt-10 grid gap-6 lg:grid-cols-3">
          {testimonials.map((t) => (
            <div
              key={t.name}
              className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card dark:border-slate-800 dark:bg-slate-900"
            >
              <p className="text-sm italic leading-relaxed text-slate-600 dark:text-slate-300">"{t.quote}"</p>
              <div className="mt-5 border-t border-slate-100 pt-4 dark:border-slate-800">
                <p className="text-sm font-bold text-[#101828] dark:text-white">{t.name}</p>
                <p className="text-xs text-slate-500">{t.role}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* CTA BANNER */}
      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-6 rounded-3xl bg-gradient-to-r from-[#101828] via-[#134E4A] to-[#0D9488] p-8 text-white shadow-xl sm:flex-row sm:items-center sm:p-10">
          <div>
            <h2 className="text-2xl font-bold sm:text-3xl">Ready to explore SkillBridge AI?</h2>
            <p className="mt-2 max-w-xl text-sm text-teal-100">
              Sign in instantly with Student, Employer, or Admin demo accounts, or register a fresh profile.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              to="/auth?mode=login"
              className="rounded-xl bg-white px-5 py-3 text-sm font-bold text-[#101828] transition hover:bg-slate-100"
            >
              Demo Login
            </Link>
            <Link
              to="/auth?mode=register"
              className="rounded-xl border border-white/30 bg-white/10 px-5 py-3 text-sm font-bold text-white transition hover:bg-white/20"
            >
              Create Account
            </Link>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="border-t border-slate-200 bg-white py-10 dark:border-slate-800 dark:bg-[#090D16]">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-6 px-4 sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <div>
            <Logo />
            <p className="mt-2 text-xs text-slate-500">
              Learn Skills. Build Experience. Get Hired. • Working Startup Prototype (2026)
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-5 text-sm font-medium text-slate-600 dark:text-slate-400">
            <a href="#about" className="hover:text-[#0D9488]">About</a>
            <button onClick={() => setModalDoc('contact')} className="hover:text-[#0D9488]">Contact</button>
            <button onClick={() => setModalDoc('privacy')} className="hover:text-[#0D9488]">Privacy Policy</button>
            <button onClick={() => setModalDoc('terms')} className="hover:text-[#0D9488]">Terms & Conditions</button>
          </div>

          <div className="flex items-center gap-3 text-slate-500">
            <a href="https://github.com" target="_blank" rel="noreferrer" aria-label="GitHub" className="rounded-lg border border-slate-200 p-2 hover:text-[#0D9488] dark:border-slate-800">
              <Github className="h-4 w-4" />
            </a>
            <a href="https://linkedin.com" target="_blank" rel="noreferrer" aria-label="LinkedIn" className="rounded-lg border border-slate-200 p-2 hover:text-[#0D9488] dark:border-slate-800">
              <Linkedin className="h-4 w-4" />
            </a>
            <a href="https://x.com" target="_blank" rel="noreferrer" aria-label="Twitter" className="rounded-lg border border-slate-200 p-2 hover:text-[#0D9488] dark:border-slate-800">
              <Twitter className="h-4 w-4" />
            </a>
          </div>
        </div>
      </footer>

      {/* Footer Info Modal */}
      {modalDoc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl dark:bg-slate-900">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
              <h3 className="text-lg font-bold capitalize text-[#101828] dark:text-white">
                {modalDoc === 'privacy' ? 'Privacy Policy' : modalDoc === 'terms' ? 'Terms & Conditions' : 'Contact SkillBridge AI'}
              </h3>
              <button onClick={() => setModalDoc(null)} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-4 space-y-3 text-sm text-slate-600 dark:text-slate-300">
              {modalDoc === 'contact' && (
                <>
                  <p>Reach the SkillBridge AI student & prototype support desk:</p>
                  <p className="flex items-center gap-2 font-semibold text-[#0D9488]">
                    <Mail className="h-4 w-4" /> support@skillbridge-demo.ai
                  </p>
                  <p>Registered users can also submit and track live support tickets in the Support Centre.</p>
                </>
              )}
              {modalDoc === 'privacy' && (
                <p>
                  Passwords are hashed securely using bcrypt, and API endpoints enforce role-based JWT authorization.
                  Private user data is never shared across unauthorized accounts. Demo records are clearly marked as illustrative data.
                </p>
              )}
              {modalDoc === 'terms' && (
                <p>
                  SkillBridge AI is an educational & startup demonstration prototype. Job opportunities, employer profiles,
                  and placement outcomes labeled as Demo are illustrative and do not guarantee employment.
                </p>
              )}
            </div>
            <div className="mt-6 flex justify-end">
              <button
                onClick={() => setModalDoc(null)}
                className="rounded-xl bg-[#0D9488] px-4 py-2 text-sm font-semibold text-white"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
