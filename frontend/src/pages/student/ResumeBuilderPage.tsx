import React, { useEffect, useState } from 'react';
import { jsPDF } from 'jspdf';
import { AlertCircle, CheckCircle2, Download, Plus, Sparkles, Trash2 } from 'lucide-react';
import { DashboardLayout } from '../../components/DashboardLayout';
import { apiRequest } from '../../services/api';

interface ResumeDoc {
  id?: number;
  title: string;
  template: 'modern' | 'executive' | 'minimal';
  personal_info: {
    full_name: string;
    email: string;
    phone: string;
    location: string;
    headline: string;
    github: string;
    linkedin: string;
  };
  education: Array<{ degree: string; institution: string; year: string; score: string }>;
  skills: string[];
  projects: Array<{ title: string; tech: string; description: string }>;
  certifications: string[];
  experience: Array<{ role: string; org: string; duration: string; highlights: string }>;
  achievements: string[];
  ai_summary: string;
  quality_score: number;
  analysis: {
    missing_sections?: string[];
    suggestions?: string[];
    suggested_keywords?: string[];
    ats_readiness?: string;
  };
}

export const ResumeBuilderPage: React.FC = () => {
  const [resume, setResume] = useState<ResumeDoc | null>(null);
  const [skillsText, setSkillsText] = useState('');
  const [certsText, setCertsText] = useState('');
  const [achieveText, setAchieveText] = useState('');
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');

  useEffect(() => {
    apiRequest<ResumeDoc[]>('/student/resumes').then((list) => {
      if (list[0]) {
        setResume(list[0]);
        setSkillsText((list[0].skills || []).join(', '));
        setCertsText((list[0].certifications || []).join('\n'));
        setAchieveText((list[0].achievements || []).join('\n'));
      }
    });
  }, []);

  const saveAndAnalyze = async (regenerateSummary = false) => {
    if (!resume) return;
    setSaving(true);
    setStatusMsg('');
    try {
      const payload = {
        ...resume,
        skills: skillsText.split(',').map((s) => s.trim()).filter(Boolean),
        certifications: certsText.split('\n').map((s) => s.trim()).filter(Boolean),
        achievements: achieveText.split('\n').map((s) => s.trim()).filter(Boolean),
        ai_summary: regenerateSummary ? null : resume.ai_summary,
      };
      const updated = await apiRequest<ResumeDoc>('/student/resumes', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setResume(updated);
      setStatusMsg('Resume saved and AI quality audit updated!');
    } catch (err: any) {
      setStatusMsg(err?.message || 'Save failed.');
    } finally {
      setSaving(false);
    }
  };

  const downloadPdf = () => {
    if (!resume) return;
    const doc = new jsPDF({ unit: 'pt', format: 'a4' });
    const margin = 42;
    let y = 48;
    const maxW = 510;

    const addWrapped = (text: string, size = 10, bold = false, color: [number, number, number] = [30, 41, 59]) => {
      doc.setFont('helvetica', bold ? 'bold' : 'normal');
      doc.setFontSize(size);
      doc.setTextColor(...color);
      const lines = doc.splitTextToSize(text, maxW);
      if (y + lines.length * (size + 4) > 790) {
        doc.addPage();
        y = 48;
      }
      doc.text(lines, margin, y);
      y += lines.length * (size + 4) + 4;
    };

    const addSectionHeader = (title: string) => {
      y += 6;
      doc.setDrawColor(13, 148, 136);
      doc.setLineWidth(1);
      addWrapped(title.toUpperCase(), 11, true, [13, 148, 136]);
      doc.line(margin, y - 4, margin + maxW, y - 4);
      y += 4;
    };

    addWrapped(resume.personal_info.full_name || 'Candidate Resume', 20, true, [16, 24, 40]);
    addWrapped(resume.personal_info.headline || '', 12, true, [13, 148, 136]);
    addWrapped(
      [resume.personal_info.email, resume.personal_info.phone, resume.personal_info.location, resume.personal_info.github]
        .filter(Boolean)
        .join('  |  '),
      9.5,
      false,
      [71, 85, 105]
    );

    if (resume.ai_summary) {
      addSectionHeader('Professional Summary');
      addWrapped(resume.ai_summary, 10);
    }

    const parsedSkills = skillsText.split(',').map((s) => s.trim()).filter(Boolean);
    if (parsedSkills.length) {
      addSectionHeader('Technical Skills');
      addWrapped(parsedSkills.join(' • '), 10);
    }

    if (resume.projects.length) {
      addSectionHeader('Projects');
      resume.projects.forEach((p) => {
        addWrapped(`${p.title} (${p.tech})`, 10.5, true);
        addWrapped(p.description, 9.5);
      });
    }

    if (resume.experience.length) {
      addSectionHeader('Experience');
      resume.experience.forEach((ex) => {
        addWrapped(`${ex.role} — ${ex.org} (${ex.duration})`, 10.5, true);
        addWrapped(ex.highlights, 9.5);
      });
    }

    if (resume.education.length) {
      addSectionHeader('Education');
      resume.education.forEach((ed) => {
        addWrapped(`${ed.degree} — ${ed.institution} (${ed.year}) ${ed.score ? `| ${ed.score}` : ''}`, 10);
      });
    }

    const certs = certsText.split('\n').map((s) => s.trim()).filter(Boolean);
    if (certs.length) {
      addSectionHeader('Certifications');
      certs.forEach((c) => addWrapped(`• ${c}`, 9.5));
    }

    const achs = achieveText.split('\n').map((s) => s.trim()).filter(Boolean);
    if (achs.length) {
      addSectionHeader('Achievements');
      achs.forEach((a) => addWrapped(`• ${a}`, 9.5));
    }

    doc.save(`${(resume.personal_info.full_name || 'SkillBridge_Resume').replace(/\s+/g, '_')}.pdf`);
  };

  if (!resume) {
    return (
      <DashboardLayout title="AI Resume Builder" subtitle="Loading your resume workspace...">
        <div className="h-64 animate-pulse rounded-2xl bg-slate-200 dark:bg-slate-800" />
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout
      title="AI Resume Builder"
      subtitle="Craft an ATS-friendly resume, audit quality, preview templates, and export to PDF."
    >
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold text-slate-500">Template:</span>
          {(['modern', 'executive', 'minimal'] as const).map((tpl) => (
            <button
              key={tpl}
              onClick={() => setResume({ ...resume, template: tpl })}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize transition ${
                resume.template === tpl ? 'bg-[#0D9488] text-white' : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              {tpl}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => saveAndAnalyze(true)}
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#0D9488] px-3.5 py-2 text-xs font-semibold text-[#0D9488] hover:bg-teal-50 dark:hover:bg-teal-950"
          >
            <Sparkles className="h-3.5 w-3.5" /> Generate AI Summary & Audit
          </button>
          <button
            onClick={() => saveAndAnalyze(false)}
            disabled={saving}
            className="rounded-xl bg-[#101828] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0D9488]"
          >
            {saving ? 'Saving...' : 'Save Resume'}
          </button>
          <button
            onClick={downloadPdf}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0D9488] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F766E]"
          >
            <Download className="h-3.5 w-3.5" /> Download PDF
          </button>
        </div>
      </div>

      {statusMsg && (
        <div className="mb-4 rounded-xl bg-teal-50 px-4 py-2.5 text-xs font-semibold text-[#0D9488] dark:bg-teal-950 dark:text-[#22D3EE]">
          {statusMsg}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* LEFT EDITOR */}
        <div className="space-y-4 lg:col-span-6">
          {/* AI Quality Audit Card */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-[#101828] dark:text-white">AI Resume Quality Audit</h3>
                <p className="text-xs text-slate-500">ATS Readiness: {resume.analysis?.ats_readiness || 'Moderate'}</p>
              </div>
              <span className="text-2xl font-extrabold text-[#0D9488]">{resume.quality_score}/100</span>
            </div>

            {resume.analysis?.missing_sections && resume.analysis.missing_sections.length > 0 && (
              <div className="mt-3 rounded-xl bg-rose-50 p-3 text-xs text-rose-700 dark:bg-rose-950/40 dark:text-rose-300">
                <p className="font-bold">Missing Sections:</p>
                <ul className="mt-1 list-disc pl-4">
                  {resume.analysis.missing_sections.map((m) => (
                    <li key={m}>{m}</li>
                  ))}
                </ul>
              </div>
            )}

            {resume.analysis?.suggestions && resume.analysis.suggestions.length > 0 && (
              <div className="mt-3 space-y-1 text-xs text-slate-600 dark:text-slate-300">
                {resume.analysis.suggestions.map((s) => (
                  <p key={s} className="flex items-start gap-1.5">
                    <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-500" /> {s}
                  </p>
                ))}
              </div>
            )}

            {resume.analysis?.suggested_keywords && resume.analysis.suggested_keywords.length > 0 && (
              <div className="mt-3 flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-bold text-slate-500">Suggested Keywords:</span>
                {resume.analysis.suggested_keywords.map((kw) => (
                  <button
                    key={kw}
                    type="button"
                    onClick={() => setSkillsText((prev) => (prev ? `${prev}, ${kw}` : kw))}
                    className="rounded-md bg-teal-50 px-2 py-0.5 text-[11px] font-semibold text-[#0D9488] hover:bg-teal-100"
                  >
                    + {kw}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Personal Info */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card dark:border-slate-800 dark:bg-slate-900">
            <h3 className="mb-3 text-sm font-bold text-[#101828] dark:text-white">Personal Details</h3>
            <div className="grid gap-3 sm:grid-cols-2">
              {(
                [
                  ['full_name', 'Full Name'],
                  ['headline', 'Target Headline'],
                  ['email', 'Email'],
                  ['phone', 'Phone'],
                  ['location', 'Location'],
                  ['github', 'GitHub / Portfolio'],
                ] as const
              ).map(([field, label]) => (
                <div key={field}>
                  <label className="block text-[11px] font-semibold text-slate-500">{label}</label>
                  <input
                    value={resume.personal_info[field] || ''}
                    onChange={(e) =>
                      setResume({
                        ...resume,
                        personal_info: { ...resume.personal_info, [field]: e.target.value },
                      })
                    }
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
              ))}
            </div>

            <div className="mt-3">
              <label className="block text-[11px] font-semibold text-slate-500">Professional Summary (Editable)</label>
              <textarea
                rows={3}
                value={resume.ai_summary}
                onChange={(e) => setResume({ ...resume, ai_summary: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 p-2.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
          </div>

          {/* Skills, Certifications & Achievements */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card dark:border-slate-800 dark:bg-slate-900">
            <h3 className="mb-3 text-sm font-bold text-[#101828] dark:text-white">Skills, Certifications & Achievements</h3>
            <div className="space-y-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-500">Technical Skills (comma-separated)</label>
                <input
                  value={skillsText}
                  onChange={(e) => setSkillsText(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-500">Certifications (one per line)</label>
                <textarea
                  rows={2}
                  value={certsText}
                  onChange={(e) => setCertsText(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 p-2.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-500">Achievements (one per line)</label>
                <textarea
                  rows={2}
                  value={achieveText}
                  onChange={(e) => setAchieveText(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 p-2.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
            </div>
          </div>

          {/* Projects Editor */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#101828] dark:text-white">Projects</h3>
              <button
                type="button"
                onClick={() =>
                  setResume({
                    ...resume,
                    projects: [...resume.projects, { title: 'New Project', tech: 'React, Python', description: '' }],
                  })
                }
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#0D9488]"
              >
                <Plus className="h-3.5 w-3.5" /> Add Project
              </button>
            </div>
            <div className="space-y-3">
              {resume.projects.map((p, idx) => (
                <div key={idx} className="rounded-xl border border-slate-100 p-3 dark:border-slate-800">
                  <div className="flex items-center justify-between gap-2">
                    <input
                      value={p.title}
                      onChange={(e) => {
                        const copy = [...resume.projects];
                        copy[idx].title = e.target.value;
                        setResume({ ...resume, projects: copy });
                      }}
                      placeholder="Project title"
                      className="flex-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setResume({ ...resume, projects: resume.projects.filter((_, i) => i !== idx) })
                      }
                      className="text-rose-500"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  <input
                    value={p.tech}
                    onChange={(e) => {
                      const copy = [...resume.projects];
                      copy[idx].tech = e.target.value;
                      setResume({ ...resume, projects: copy });
                    }}
                    placeholder="Tech stack"
                    className="mt-2 w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
                  />
                  <textarea
                    rows={2}
                    value={p.description}
                    onChange={(e) => {
                      const copy = [...resume.projects];
                      copy[idx].description = e.target.value;
                      setResume({ ...resume, projects: copy });
                    }}
                    placeholder="Key impact & outcome..."
                    className="mt-2 w-full rounded-lg border border-slate-200 p-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Education & Experience */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#101828] dark:text-white">Education & Experience</h3>
              <button
                type="button"
                onClick={() =>
                  setResume({
                    ...resume,
                    experience: [...resume.experience, { role: 'Intern', org: 'Company', duration: '2026', highlights: '' }],
                  })
                }
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#0D9488]"
              >
                <Plus className="h-3.5 w-3.5" /> Add Experience
              </button>
            </div>
            {resume.education.map((ed, idx) => (
              <div key={idx} className="mb-3 grid gap-2 rounded-xl border border-slate-100 p-3 sm:grid-cols-2 dark:border-slate-800">
                <input
                  value={ed.degree}
                  onChange={(e) => {
                    const copy = [...resume.education];
                    copy[idx].degree = e.target.value;
                    setResume({ ...resume, education: copy });
                  }}
                  placeholder="Degree"
                  className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
                />
                <input
                  value={ed.institution}
                  onChange={(e) => {
                    const copy = [...resume.education];
                    copy[idx].institution = e.target.value;
                    setResume({ ...resume, education: copy });
                  }}
                  placeholder="Institution"
                  className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
                />
                <input
                  value={ed.year}
                  onChange={(e) => {
                    const copy = [...resume.education];
                    copy[idx].year = e.target.value;
                    setResume({ ...resume, education: copy });
                  }}
                  placeholder="Year"
                  className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
                />
                <input
                  value={ed.score}
                  onChange={(e) => {
                    const copy = [...resume.education];
                    copy[idx].score = e.target.value;
                    setResume({ ...resume, education: copy });
                  }}
                  placeholder="CGPA / %"
                  className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
            ))}
            {resume.experience.map((ex, idx) => (
              <div key={idx} className="mt-2 rounded-xl border border-slate-100 p-3 dark:border-slate-800">
                <div className="grid gap-2 sm:grid-cols-3">
                  <input
                    value={ex.role}
                    onChange={(e) => {
                      const copy = [...resume.experience];
                      copy[idx].role = e.target.value;
                      setResume({ ...resume, experience: copy });
                    }}
                    placeholder="Role"
                    className="rounded-lg border border-slate-200 px-2 py-1 text-xs dark:border-slate-700 dark:bg-slate-800"
                  />
                  <input
                    value={ex.org}
                    onChange={(e) => {
                      const copy = [...resume.experience];
                      copy[idx].org = e.target.value;
                      setResume({ ...resume, experience: copy });
                    }}
                    placeholder="Organization"
                    className="rounded-lg border border-slate-200 px-2 py-1 text-xs dark:border-slate-700 dark:bg-slate-800"
                  />
                  <input
                    value={ex.duration}
                    onChange={(e) => {
                      const copy = [...resume.experience];
                      copy[idx].duration = e.target.value;
                      setResume({ ...resume, experience: copy });
                    }}
                    placeholder="Duration"
                    className="rounded-lg border border-slate-200 px-2 py-1 text-xs dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
                <textarea
                  rows={2}
                  value={ex.highlights}
                  onChange={(e) => {
                    const copy = [...resume.experience];
                    copy[idx].highlights = e.target.value;
                    setResume({ ...resume, experience: copy });
                  }}
                  placeholder="Highlights..."
                  className="mt-2 w-full rounded-lg border border-slate-200 p-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
            ))}
          </div>
        </div>

        {/* RIGHT LIVE PREVIEW */}
        <div className="lg:col-span-6">
          <div
            className={`sticky top-24 rounded-2xl border bg-white p-7 text-slate-800 shadow-xl ${
              resume.template === 'executive'
                ? 'border-t-8 border-t-[#101828]'
                : resume.template === 'modern'
                ? 'border-t-8 border-t-[#0D9488]'
                : 'border-slate-200'
            }`}
          >
            <div className={resume.template === 'minimal' ? '' : 'border-b border-slate-200 pb-4'}>
              <h2 className="text-2xl font-extrabold text-[#101828]">{resume.personal_info.full_name}</h2>
              <p className="text-sm font-semibold text-[#0D9488]">{resume.personal_info.headline}</p>
              <p className="mt-1 text-xs text-slate-500">
                {[resume.personal_info.email, resume.personal_info.phone, resume.personal_info.location, resume.personal_info.github]
                  .filter(Boolean)
                  .join(' • ')}
              </p>
            </div>

            {resume.ai_summary && (
              <div className="mt-4">
                <h4 className="text-xs font-bold uppercase tracking-wider text-[#0D9488]">Summary</h4>
                <p className="mt-1 text-xs leading-relaxed text-slate-700">{resume.ai_summary}</p>
              </div>
            )}

            <div className="mt-4">
              <h4 className="text-xs font-bold uppercase tracking-wider text-[#0D9488]">Technical Skills</h4>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {skillsText
                  .split(',')
                  .map((s) => s.trim())
                  .filter(Boolean)
                  .map((s) => (
                    <span key={s} className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                      {s}
                    </span>
                  ))}
              </div>
            </div>

            {resume.projects.length > 0 && (
              <div className="mt-4">
                <h4 className="text-xs font-bold uppercase tracking-wider text-[#0D9488]">Projects</h4>
                <div className="mt-1.5 space-y-2">
                  {resume.projects.map((p, i) => (
                    <div key={i}>
                      <p className="text-xs font-bold text-[#101828]">
                        {p.title} <span className="font-normal text-slate-500">({p.tech})</span>
                      </p>
                      <p className="text-[11px] text-slate-600">{p.description}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {resume.experience.length > 0 && (
              <div className="mt-4">
                <h4 className="text-xs font-bold uppercase tracking-wider text-[#0D9488]">Experience</h4>
                <div className="mt-1.5 space-y-2">
                  {resume.experience.map((ex, i) => (
                    <div key={i}>
                      <p className="text-xs font-bold text-[#101828]">
                        {ex.role} — {ex.org} <span className="font-normal text-slate-500">({ex.duration})</span>
                      </p>
                      <p className="text-[11px] text-slate-600">{ex.highlights}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {resume.education.length > 0 && (
              <div className="mt-4">
                <h4 className="text-xs font-bold uppercase tracking-wider text-[#0D9488]">Education</h4>
                {resume.education.map((ed, i) => (
                  <p key={i} className="mt-1 text-xs text-slate-700">
                    <strong>{ed.degree}</strong> — {ed.institution} ({ed.year}) {ed.score && `• ${ed.score}`}
                  </p>
                ))}
              </div>
            )}

            {certsText.trim() && (
              <div className="mt-4">
                <h4 className="text-xs font-bold uppercase tracking-wider text-[#0D9488]">Certifications</h4>
                <ul className="mt-1 list-disc pl-4 text-[11px] text-slate-700">
                  {certsText.split('\n').filter(Boolean).map((c, i) => (
                    <li key={i}>{c}</li>
                  ))}
                </ul>
              </div>
            )}

            {achieveText.trim() && (
              <div className="mt-4">
                <h4 className="text-xs font-bold uppercase tracking-wider text-[#0D9488]">Achievements</h4>
                <ul className="mt-1 list-disc pl-4 text-[11px] text-slate-700">
                  {achieveText.split('\n').filter(Boolean).map((a, i) => (
                    <li key={i}>{a}</li>
                  ))}
                </ul>
              </div>
            )}

            <div className="mt-5 flex items-center gap-1.5 border-t border-slate-100 pt-3 text-[11px] text-slate-400">
              <CheckCircle2 className="h-3.5 w-3.5 text-[#0D9488]" /> Live ATS Preview ({resume.template} template)
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};
