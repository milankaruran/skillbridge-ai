import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  Plus,
  RefreshCw,
  Save,
  Sparkles,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { DashboardLayout } from '../../components/DashboardLayout';
import { apiRequest } from '../../services/api';

interface ProjectOption {
  id: number;
  title: string;
  level: string;
  category: string;
  description: string;
  required_skills: string[];
}

interface CandidateStudent {
  user_id: number;
  full_name: string;
  education: string;
  experience_level: string;
  preferred_job_role: string;
  availability: string;
  technical_skills: string[];
  career_interests: string[];
  career_readiness_score: number;
}

interface RecommendedMember {
  user_id: number;
  full_name: string;
  education: string;
  experience_level?: string;
  availability: string;
  technical_skills: string[];
  assigned_role: string;
  matched_skills: string[];
  complementary_skills: string[];
  compatibility_score: number;
  explanation: string;
}

interface TeamRecommendation {
  project_id?: number | null;
  project_title: string;
  description: string;
  schedule: string;
  learning_goal: string;
  required_skills: string[];
  covered_skills: string[];
  missing_skills: string[];
  coverage_score: number;
  matching_mode: string;
  ai_summary: string;
  members: RecommendedMember[];
}

interface SavedTeam {
  id: number;
  creator_id: number;
  creator_name: string;
  is_owner: boolean;
  project_id: number | null;
  project_title: string;
  team_name: string;
  description: string;
  required_skills: string[];
  covered_skills: string[];
  missing_skills: string[];
  schedule: string;
  learning_goal: string;
  coverage_score: number;
  matching_mode: string;
  ai_summary: string;
  is_demo: boolean;
  members: RecommendedMember[];
}

function computeLocalCoverage(reqSkills: string[], members: RecommendedMember[]) {
  const clean = reqSkills.map((s) => s.trim()).filter(Boolean);
  if (!clean.length) return { covered: [], missing: [], score: 100 };
  const allSkills = members.flatMap((m) => (m.technical_skills || []).map((s) => s.toLowerCase()));
  const covered = clean.filter((req) => {
    const r = req.toLowerCase();
    return allSkills.some((cs) => cs === r || cs.includes(r) || r.includes(cs));
  });
  const missing = clean.filter((req) => !covered.includes(req));
  return { covered, missing, score: Math.round((covered.length / clean.length) * 100) };
}

export const TeamFormationLabPage: React.FC = () => {
  const [tab, setTab] = useState<'builder' | 'saved'>('builder');
  const [projects, setProjects] = useState<ProjectOption[]>([]);
  const [candidates, setCandidates] = useState<CandidateStudent[]>([]);
  const [savedTeams, setSavedTeams] = useState<SavedTeam[]>([]);

  const [sourceMode, setSourceMode] = useState<'existing' | 'custom'>('existing');
  const [selectedProjectId, setSelectedProjectId] = useState<number | ''>('');
  const [projectTitle, setProjectTitle] = useState('');
  const [description, setDescription] = useState('');
  const [skillsInput, setSkillsInput] = useState('Python, React, SQL, Machine Learning');
  const [schedule, setSchedule] = useState('Weekends');
  const [teamSize, setTeamSize] = useState(4);
  const [learningGoal, setLearningGoal] = useState('Build an end-to-end portfolio capstone');

  const [variationSeed, setVariationSeed] = useState(0);
  const [recommendation, setRecommendation] = useState<TeamRecommendation | null>(null);
  const [teamName, setTeamName] = useState('');
  const [editingTeamId, setEditingTeamId] = useState<number | null>(null);

  const [addMemberId, setAddMemberId] = useState<number | ''>('');
  const [loadingInit, setLoadingInit] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 4000);
  };

  const loadInitial = async () => {
    setLoadingInit(true);
    setError('');
    try {
      const [projs, cands, teams] = await Promise.all([
        apiRequest<ProjectOption[]>('/teams/projects'),
        apiRequest<CandidateStudent[]>('/teams/candidates'),
        apiRequest<SavedTeam[]>('/teams'),
      ]);
      setProjects(projs);
      setCandidates(cands);
      setSavedTeams(teams);
      if (projs.length > 0 && !selectedProjectId) {
        const preferred = projs.find((p) => p.title.includes('AI Career')) || projs[0];
        setSelectedProjectId(preferred.id);
        setProjectTitle(preferred.title);
        setDescription(preferred.description);
        setSkillsInput((preferred.required_skills || []).join(', '));
      }
    } catch (err: any) {
      setError(err?.message || 'Unable to load AI Team Formation Lab.');
    } finally {
      setLoadingInit(false);
    }
  };

  useEffect(() => {
    loadInitial();
  }, []);

  const handleSelectProject = (pidStr: string) => {
    const pid = Number(pidStr);
    setSelectedProjectId(pid || '');
    const proj = projects.find((p) => p.id === pid);
    if (proj) {
      setProjectTitle(proj.title);
      setDescription(proj.description);
      setSkillsInput((proj.required_skills || []).join(', '));
    }
  };

  const runRecommend = async (nextSeed: number) => {
    const reqSkills = skillsInput.split(',').map((s) => s.trim()).filter(Boolean);
    if (!projectTitle.trim()) {
      setError('Please select a project or enter a custom project title.');
      return;
    }
    if (reqSkills.length === 0) {
      setError('Please specify at least one required skill.');
      return;
    }
    setGenerating(true);
    setError('');
    try {
      const res = await apiRequest<TeamRecommendation>('/teams/recommend', {
        method: 'POST',
        body: JSON.stringify({
          project_id: sourceMode === 'existing' && selectedProjectId ? selectedProjectId : null,
          project_title: projectTitle.trim(),
          description: description.trim(),
          required_skills: reqSkills,
          schedule,
          team_size: teamSize,
          learning_goal: learningGoal.trim(),
          variation_seed: nextSeed,
        }),
      });
      setRecommendation(res);
      setVariationSeed(nextSeed);
      if (!teamName.trim()) {
        setTeamName(`${res.project_title.split(' ').slice(0, 2).join(' ')} Squad`);
      }
      setEditingTeamId(null);
    } catch (err: any) {
      setError(err?.message || 'Failed to generate team recommendation.');
    } finally {
      setGenerating(false);
    }
  };

  const removeMember = (uid: number) => {
    if (!recommendation) return;
    const nextMembers = recommendation.members.filter((m) => m.user_id !== uid);
    const cov = computeLocalCoverage(recommendation.required_skills, nextMembers);
    setRecommendation({
      ...recommendation,
      members: nextMembers,
      covered_skills: cov.covered,
      missing_skills: cov.missing,
      coverage_score: cov.score,
    });
  };

  const addManualMember = () => {
    if (!recommendation || !addMemberId) return;
    const cand = candidates.find((c) => c.user_id === Number(addMemberId));
    if (!cand) return;
    if (recommendation.members.some((m) => m.user_id === cand.user_id)) return;

    const matched = recommendation.required_skills.filter((req) =>
      (cand.technical_skills || []).some(
        (s) => s.toLowerCase() === req.toLowerCase() || s.toLowerCase().includes(req.toLowerCase())
      )
    );
    const newMember: RecommendedMember = {
      user_id: cand.user_id,
      full_name: cand.full_name,
      education: cand.education,
      availability: cand.availability,
      technical_skills: cand.technical_skills,
      assigned_role: cand.preferred_job_role || 'Collaborator',
      matched_skills: matched,
      complementary_skills: matched,
      compatibility_score: 80,
      explanation: `Manually added (${cand.availability} availability; covers ${matched.join(', ') || 'cross-functional support'}).`,
    };
    const nextMembers = [...recommendation.members, newMember];
    const cov = computeLocalCoverage(recommendation.required_skills, nextMembers);
    setRecommendation({
      ...recommendation,
      members: nextMembers,
      covered_skills: cov.covered,
      missing_skills: cov.missing,
      coverage_score: cov.score,
    });
    setAddMemberId('');
  };

  const updateMemberRole = (uid: number, role: string) => {
    if (!recommendation) return;
    setRecommendation({
      ...recommendation,
      members: recommendation.members.map((m) => (m.user_id === uid ? { ...m, assigned_role: role } : m)),
    });
  };

  const handleSaveTeam = async () => {
    if (!recommendation) return;
    if (!teamName.trim()) {
      setError('Please enter a Team Name before saving.');
      return;
    }
    if (recommendation.members.length === 0) {
      setError('Team must include at least 1 member.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const membersPayload = recommendation.members.map((m) => ({
        user_id: m.user_id,
        assigned_role: m.assigned_role,
        matched_skills: m.matched_skills,
        complementary_skills: m.complementary_skills,
        compatibility_score: m.compatibility_score,
        explanation: m.explanation,
      }));

      if (editingTeamId) {
        await apiRequest(`/teams/${editingTeamId}`, {
          method: 'PUT',
          body: JSON.stringify({
            team_name: teamName.trim(),
            schedule: recommendation.schedule,
            learning_goal: recommendation.learning_goal,
            members: membersPayload,
          }),
        });
        showToast('Saved team changes updated!');
      } else {
        await apiRequest('/teams', {
          method: 'POST',
          body: JSON.stringify({
            project_id: recommendation.project_id ?? null,
            project_title: recommendation.project_title,
            team_name: teamName.trim(),
            description: recommendation.description,
            required_skills: recommendation.required_skills,
            schedule: recommendation.schedule,
            learning_goal: recommendation.learning_goal,
            matching_mode: recommendation.matching_mode,
            ai_summary: recommendation.ai_summary,
            members: membersPayload,
          }),
        });
        showToast('Team saved! View it anytime in Saved Teams.');
      }
      const teams = await apiRequest<SavedTeam[]>('/teams');
      setSavedTeams(teams);
      setTab('saved');
    } catch (err: any) {
      setError(err?.message || 'Failed to save team.');
    } finally {
      setSaving(false);
    }
  };

  const loadTeamIntoEditor = (t: SavedTeam) => {
    setEditingTeamId(t.id);
    setTeamName(t.team_name);
    setProjectTitle(t.project_title);
    setSkillsInput((t.required_skills || []).join(', '));
    setSchedule(t.schedule);
    setLearningGoal(t.learning_goal);
    setRecommendation({
      project_id: t.project_id,
      project_title: t.project_title,
      description: t.description,
      schedule: t.schedule,
      learning_goal: t.learning_goal,
      required_skills: t.required_skills,
      covered_skills: t.covered_skills,
      missing_skills: t.missing_skills,
      coverage_score: t.coverage_score,
      matching_mode: t.matching_mode,
      ai_summary: t.ai_summary,
      members: t.members,
    });
    setTab('builder');
  };

  const handleDeleteTeam = async (id: number) => {
    try {
      await apiRequest(`/teams/${id}`, { method: 'DELETE' });
      showToast('Saved team deleted.');
      setSavedTeams((prev) => prev.filter((t) => t.id !== id));
    } catch (err: any) {
      setError(err?.message || 'Unable to delete team.');
    }
  };

  const availableToAdd = recommendation
    ? candidates.filter((c) => !recommendation.members.some((m) => m.user_id === c.user_id))
    : candidates;

  return (
    <DashboardLayout
      title="AI Team Formation Lab"
      subtitle="Build balanced project teams based on complementary skills, availability, proficiency, and learning goals."
    >
      {/* Top Tabs */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex rounded-xl bg-white p-1 shadow-card dark:bg-slate-900">
          <button
            onClick={() => setTab('builder')}
            className={`rounded-lg px-4 py-2 text-xs font-bold transition ${
              tab === 'builder' ? 'bg-[#0D9488] text-white' : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            Team Builder & AI Matcher
          </button>
          <button
            onClick={() => setTab('saved')}
            className={`rounded-lg px-4 py-2 text-xs font-bold transition ${
              tab === 'saved' ? 'bg-[#0D9488] text-white' : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            Saved Teams ({savedTeams.length})
          </button>
        </div>
      </div>

      {toast && (
        <div className="mb-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0" /> {toast}
        </div>
      )}

      {error && (
        <div className="mb-4 flex items-center justify-between rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700">
          <span>{error}</span>
          <button onClick={() => setError('')} aria-label="Dismiss error"><X className="h-4 w-4" /></button>
        </div>
      )}

      {loadingInit ? (
        <div className="h-64 animate-pulse rounded-2xl bg-slate-200 dark:bg-slate-800" />
      ) : tab === 'builder' ? (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* LEFT: Project Configurator */}
          <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-card dark:border-slate-800 dark:bg-slate-900 lg:col-span-5">
            <h2 className="text-base font-bold text-[#101828] dark:text-white">
              1. Select or Create Project Brief
            </h2>

            <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
              <button
                type="button"
                onClick={() => setSourceMode('existing')}
                className={`rounded-lg py-1.5 text-xs font-semibold ${
                  sourceMode === 'existing' ? 'bg-white text-[#101828] shadow-sm dark:bg-slate-700 dark:text-white' : 'text-slate-500'
                }`}
              >
                Catalog Project
              </button>
              <button
                type="button"
                onClick={() => {
                  setSourceMode('custom');
                  setSelectedProjectId('');
                  setProjectTitle('');
                  setDescription('');
                }}
                className={`rounded-lg py-1.5 text-xs font-semibold ${
                  sourceMode === 'custom' ? 'bg-white text-[#101828] shadow-sm dark:bg-slate-700 dark:text-white' : 'text-slate-500'
                }`}
              >
                Custom Project
              </button>
            </div>

            {sourceMode === 'existing' && (
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Choose Project Blueprint
                </label>
                <select
                  value={selectedProjectId}
                  onChange={(e) => handleSelectProject(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                >
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title} ({p.level})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300">Project Title</label>
              <input
                value={projectTitle}
                onChange={(e) => setProjectTitle(e.target.value)}
                placeholder="e.g., Campus Smart Assistant"
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300">
                Required Skills (comma-separated)
              </label>
              <input
                value={skillsInput}
                onChange={(e) => setSkillsInput(e.target.value)}
                placeholder="Python, React, SQL, UI Design"
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300">Schedule</label>
                <select
                  value={schedule}
                  onChange={(e) => setSchedule(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                >
                  <option>Weekends</option>
                  <option>Weekdays Evening</option>
                  <option>Flexible</option>
                  <option>Mornings</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300">Team Size</label>
                <select
                  value={teamSize}
                  onChange={(e) => setTeamSize(Number(e.target.value))}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                >
                  {[2, 3, 4, 5, 6].map((n) => (
                    <option key={n} value={n}>{n} Members</option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300">Team Learning Goal</label>
              <input
                value={learningGoal}
                onChange={(e) => setLearningGoal(e.target.value)}
                placeholder="e.g., Ship full-stack AI MVP & practice React"
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
              />
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                disabled={generating}
                onClick={() => runRecommend(0)}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#0D9488] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#0F766E] disabled:opacity-60"
              >
                <Sparkles className="h-4 w-4" /> {generating ? 'Matching...' : 'Recommend AI Team'}
              </button>
              {recommendation && (
                <button
                  type="button"
                  disabled={generating}
                  onClick={() => runRecommend(variationSeed + 1)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs font-semibold hover:bg-slate-50 dark:border-slate-700"
                >
                  <RefreshCw className="h-3.5 w-3.5" /> Regenerate
                </button>
              )}
            </div>
          </div>

          {/* RIGHT: Team Recommendation & Editor */}
          <div className="space-y-4 lg:col-span-7">
            {!recommendation ? (
              <div className="flex h-full min-h-[340px] flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center dark:border-slate-700 dark:bg-slate-900">
                <Users className="h-11 w-11 text-[#0D9488]" />
                <h3 className="mt-3 text-base font-bold text-[#101828] dark:text-white">
                  Ready to Form Your Ideal Team
                </h3>
                <p className="mt-1 max-w-md text-xs leading-relaxed text-slate-500">
                  Configure your project requirements and schedule on the left, then click <strong>Recommend AI Team</strong> to match complementary peers.
                </p>
              </div>
            ) : (
              <>
                {/* Coverage & Mode Summary Card */}
                <div className="rounded-2xl border border-teal-200 bg-gradient-to-r from-[#101828] to-[#134E4A] p-5 text-white shadow-soft">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-3 py-1 text-[11px] font-semibold text-[#22D3EE]">
                        <Sparkles className="h-3 w-3" />
                        {recommendation.matching_mode === 'external_ai'
                          ? 'External AI Enhanced Matching'
                          : 'Transparent Matching Algorithm (45% Skills • 25% Schedule • 15% Proficiency • 15% Goals)'}
                      </span>
                      <h3 className="mt-2 text-lg font-extrabold">{recommendation.project_title}</h3>
                      <p className="mt-1 text-xs leading-relaxed text-teal-100">{recommendation.ai_summary}</p>
                    </div>
                    <div className="rounded-xl bg-white/10 px-4 py-2.5 text-center">
                      <p className="text-2xl font-extrabold text-[#22D3EE]">{recommendation.coverage_score}%</p>
                      <p className="text-[10px] uppercase tracking-wider text-teal-100">Skill Coverage</p>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {recommendation.covered_skills.map((s) => (
                      <span key={s} className="rounded-md bg-emerald-500/25 px-2 py-0.5 text-[11px] font-semibold text-emerald-200">
                        ✓ {s}
                      </span>
                    ))}
                    {recommendation.missing_skills.map((s) => (
                      <span key={s} className="inline-flex items-center gap-1 rounded-md bg-amber-500/25 px-2 py-0.5 text-[11px] font-semibold text-amber-200">
                        <AlertTriangle className="h-3 w-3" /> Missing: {s}
                      </span>
                    ))}
                  </div>
                  {recommendation.missing_skills.length > 0 && (
                    <p className="mt-2 text-[11px] text-amber-200">
                      Tip: Add a member with {recommendation.missing_skills.join(', ')} below or learn it in the{' '}
                      <Link to="/skill-swap" className="underline font-bold">Skill Swap Marketplace</Link>.
                    </p>
                  )}
                </div>

                {/* Member Cards */}
                <div className="space-y-3">
                  {recommendation.members.map((m) => (
                    <div
                      key={m.user_id}
                      className="rounded-2xl border border-slate-200 bg-white p-4 shadow-card dark:border-slate-800 dark:bg-slate-900"
                    >
                      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                        <div className="flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <h4 className="text-sm font-bold text-[#101828] dark:text-white">{m.full_name}</h4>
                            <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-[11px] font-bold text-[#0D9488] dark:bg-teal-950 dark:text-[#22D3EE]">
                              {m.compatibility_score}% Fit
                            </span>
                            <span className="text-[11px] text-slate-500">{m.availability}</span>
                          </div>
                          <p className="text-[11px] text-slate-500">{m.education}</p>
                          <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                            {m.explanation}
                          </p>
                          <div className="mt-2 flex flex-wrap gap-1">
                            {m.technical_skills.map((s) => (
                              <span key={s} className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-medium dark:bg-slate-800">
                                {s}
                              </span>
                            ))}
                          </div>
                        </div>

                        <div className="flex flex-col gap-2 sm:w-48">
                          <input
                            aria-label={`Role for ${m.full_name}`}
                            value={m.assigned_role}
                            onChange={(e) => updateMemberRole(m.user_id, e.target.value)}
                            className="rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800"
                          />
                          <button
                            type="button"
                            onClick={() => removeMember(m.user_id)}
                            className="inline-flex items-center justify-center gap-1 rounded-xl border border-rose-200 py-1.5 text-[11px] font-semibold text-rose-600 hover:bg-rose-50"
                          >
                            <Trash2 className="h-3 w-3" /> Remove Member
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Adjust / Add Member + Save Team Bar */}
                <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-card dark:border-slate-800 dark:bg-slate-900">
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      aria-label="Select candidate to add"
                      value={addMemberId}
                      onChange={(e) => setAddMemberId(e.target.value ? Number(e.target.value) : '')}
                      className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                    >
                      <option value="">Adjust team: add another student candidate...</option>
                      {availableToAdd.map((c) => (
                        <option key={c.user_id} value={c.user_id}>
                          {c.full_name} ({c.availability} • {(c.technical_skills || []).slice(0, 3).join(', ')})
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      disabled={!addMemberId}
                      onClick={addManualMember}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[#0D9488] px-3.5 py-2 text-xs font-semibold text-[#0D9488] disabled:opacity-50"
                    >
                      <UserPlus className="h-3.5 w-3.5" /> Add
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                    <input
                      value={teamName}
                      onChange={(e) => setTeamName(e.target.value)}
                      placeholder="Enter Team Name (e.g., Nova Squad)"
                      className="flex-1 rounded-xl border border-slate-200 px-3 py-2.5 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800"
                    />
                    <button
                      type="button"
                      disabled={saving}
                      onClick={handleSaveTeam}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#101828] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#0D9488] disabled:opacity-60"
                    >
                      <Save className="h-4 w-4" /> {saving ? 'Saving...' : editingTeamId ? 'Update Saved Team' : 'Save Team'}
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      ) : savedTeams.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center dark:border-slate-700 dark:bg-slate-900">
          <Users className="mx-auto h-9 w-9 text-slate-400" />
          <h3 className="mt-3 text-sm font-bold">No Saved Teams Yet</h3>
          <p className="mt-1 text-xs text-slate-500">Generate a team in the Team Builder and save it to collaborate.</p>
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {savedTeams.map((t) => (
            <div key={t.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-[10px] font-bold text-[#0D9488] dark:bg-teal-950 dark:text-[#22D3EE]">
                    {t.coverage_score}% Skill Coverage • {t.schedule}
                  </span>
                  <h3 className="mt-2 text-lg font-bold text-[#101828] dark:text-white">{t.team_name}</h3>
                  <p className="text-xs font-medium text-slate-500">Project: {t.project_title}</p>
                </div>
                {t.is_owner && (
                  <div className="flex gap-1.5">
                    <button
                      onClick={() => loadTeamIntoEditor(t)}
                      className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-[#0D9488] hover:bg-teal-50 dark:border-slate-700"
                    >
                      Adjust
                    </button>
                    <button
                      onClick={() => handleDeleteTeam(t.id)}
                      aria-label="Delete saved team"
                      className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                )}
              </div>

              <p className="mt-2 text-xs text-slate-600 dark:text-slate-300">{t.ai_summary}</p>

              {t.missing_skills.length > 0 && (
                <p className="mt-2 text-xs font-semibold text-amber-600">
                  Missing skills: {t.missing_skills.join(', ')}
                </p>
              )}

              <div className="mt-4 space-y-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                {t.members.map((m) => (
                  <div key={m.user_id} className="flex items-center justify-between rounded-xl bg-[#F8FAFC] px-3 py-2 text-xs dark:bg-slate-800/60">
                    <div>
                      <p className="font-bold text-[#101828] dark:text-white">{m.full_name}</p>
                      <p className="text-[11px] text-slate-500">{m.assigned_role}</p>
                    </div>
                    <span className="font-bold text-[#0D9488]">{m.compatibility_score}% Fit</span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </DashboardLayout>
  );
};
