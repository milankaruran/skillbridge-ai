import React, { useEffect, useState } from 'react';
import {
  ArrowLeftRight,
  Award,
  CheckCircle2,
  Clock,
  Coins,
  Plus,
  Search,
  Send,
  ShieldCheck,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';
import { DashboardLayout } from '../../components/DashboardLayout';
import { useAuth } from '../../context/AuthContext';
import { apiRequest } from '../../services/api';

interface SwapListing {
  id: number;
  user_id: number;
  student_name: string;
  education: string;
  skill_level: string;
  learning_credits: number;
  completed_swaps: number;
  teach_skill: string;
  teach_level: 'Beginner' | 'Intermediate' | 'Advanced';
  learn_skill: string;
  learn_level: 'Beginner' | 'Intermediate' | 'Advanced';
  availability: string;
  session_format: string;
  description: string;
  is_active: boolean;
  is_demo: boolean;
  is_mine: boolean;
  has_active_proposal: boolean;
}

interface SwapExchange {
  id: number;
  listing_id: number;
  proposer_id: number;
  proposer_name: string;
  recipient_id: number;
  recipient_name: string;
  offered_skill: string;
  requested_skill: string;
  proposed_schedule: string;
  message: string;
  status: 'pending' | 'accepted' | 'declined' | 'cancelled' | 'completed';
  proposer_confirmed: boolean;
  recipient_confirmed: boolean;
  credits_awarded: boolean;
  credit_amount: number;
  direction: 'incoming' | 'outgoing';
  my_confirmed: boolean;
  partner_confirmed: boolean;
  created_at: string;
  completed_at: string | null;
}

interface CreditSummary {
  credit_balance: number;
  completed_exchanges: number;
  transactions: Array<{
    id: number;
    exchange_id: number | null;
    amount: number;
    tx_type: string;
    reason: string;
    created_at: string;
  }>;
}

export const SkillSwapPage: React.FC = () => {
  const { refreshUser } = useAuth();
  const [tab, setTab] = useState<'marketplace' | 'exchanges' | 'mine'>('marketplace');
  const [listings, setListings] = useState<SwapListing[]>([]);
  const [myListings, setMyListings] = useState<SwapListing[]>([]);
  const [exchanges, setExchanges] = useState<SwapExchange[]>([]);
  const [credits, setCredits] = useState<CreditSummary>({
    credit_balance: 0,
    completed_exchanges: 0,
    transactions: [],
  });

  const [search, setSearch] = useState('');
  const [skillFilter, setSkillFilter] = useState('');
  const [levelFilter, setLevelFilter] = useState('all');
  const [availFilter, setAvailFilter] = useState('all');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  const [createOpen, setCreateOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [newListing, setNewListing] = useState({
    teach_skill: '',
    teach_level: 'Intermediate',
    learn_skill: '',
    learn_level: 'Beginner',
    availability: 'Weekends',
    session_format: '1-on-1 Video',
    description: '',
  });

  const [proposeTarget, setProposeTarget] = useState<SwapListing | null>(null);
  const [offeredSkill, setOfferedSkill] = useState('');
  const [proposedSchedule, setProposedSchedule] = useState('Weekends');
  const [proposalMessage, setProposalMessage] = useState('');
  const [proposing, setProposing] = useState(false);
  const [actionBusyId, setActionBusyId] = useState<number | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 4000);
  };

  const loadAll = async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set('search', search.trim());
      if (skillFilter.trim()) params.set('skill', skillFilter.trim());
      if (levelFilter !== 'all') params.set('level', levelFilter);
      if (availFilter !== 'all') params.set('availability', availFilter);

      const [mkt, mine, exs, creds] = await Promise.all([
        apiRequest<SwapListing[]>(`/swap/listings?${params.toString()}`),
        apiRequest<SwapListing[]>('/swap/listings?only_mine=true'),
        apiRequest<SwapExchange[]>('/swap/exchanges'),
        apiRequest<CreditSummary>('/swap/credits'),
      ]);
      setListings(mkt);
      setMyListings(mine);
      setExchanges(exs);
      setCredits(creds);
    } catch (err: any) {
      setError(err?.message || 'Failed to load Skill Swap Marketplace.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, [levelFilter, availFilter]);

  const handleCreateListing = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setCreating(true);
    try {
      await apiRequest('/swap/listings', {
        method: 'POST',
        body: JSON.stringify(newListing),
      });
      setCreateOpen(false);
      setNewListing({
        teach_skill: '',
        teach_level: 'Intermediate',
        learn_skill: '',
        learn_level: 'Beginner',
        availability: 'Weekends',
        session_format: '1-on-1 Video',
        description: '',
      });
      showToast('Skill swap listing published to marketplace!');
      await loadAll();
    } catch (err: any) {
      setError(err?.message || 'Could not create listing.');
    } finally {
      setCreating(false);
    }
  };

  const handlePropose = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!proposeTarget) return;
    setProposing(true);
    setError('');
    try {
      await apiRequest('/swap/exchanges', {
        method: 'POST',
        body: JSON.stringify({
          listing_id: proposeTarget.id,
          offered_skill: offeredSkill,
          proposed_schedule: proposedSchedule,
          message: proposalMessage,
        }),
      });
      setProposeTarget(null);
      setOfferedSkill('');
      setProposalMessage('');
      showToast('Exchange proposal sent! Track it under Exchanges & Status.');
      await loadAll();
    } catch (err: any) {
      setError(err?.message || 'Could not send proposal.');
    } finally {
      setProposing(false);
    }
  };

  const handleExchangeAction = async (
    id: number,
    action: 'accept' | 'decline' | 'cancel' | 'confirm'
  ) => {
    setActionBusyId(id);
    setError('');
    try {
      const updated = await apiRequest<SwapExchange>(`/swap/exchanges/${id}/${action}`, {
        method: 'POST',
      });
      if (action === 'confirm') {
        if (updated.credits_awarded) {
          showToast(`Both partners confirmed! +${updated.credit_amount} verified learning credits awarded to both students.`);
        } else {
          showToast('Completion confirmed! Credits will be awarded once your partner also confirms.');
        }
      } else {
        showToast(`Exchange ${action}ed.`);
      }
      await Promise.all([loadAll(), refreshUser()]);
    } catch (err: any) {
      setError(err?.message || `Failed to ${action} exchange.`);
    } finally {
      setActionBusyId(null);
    }
  };

  const handleToggleMyListing = async (l: SwapListing) => {
    try {
      await apiRequest(`/swap/listings/${l.id}`, {
        method: 'PUT',
        body: JSON.stringify({ is_active: !l.is_active }),
      });
      await loadAll();
    } catch (err: any) {
      setError(err?.message || 'Failed to update listing.');
    }
  };

  const handleDeleteMyListing = async (id: number) => {
    try {
      await apiRequest(`/swap/listings/${id}`, { method: 'DELETE' });
      showToast('Listing removed.');
      await loadAll();
    } catch (err: any) {
      setError(err?.message || 'Failed to delete listing.');
    }
  };

  const pendingIncomingCount = exchanges.filter(
    (e) => e.direction === 'incoming' && e.status === 'pending'
  ).length;

  return (
    <DashboardLayout
      title="Skill Swap Marketplace"
      subtitle="Teach what you know, learn what you need, and earn verified learning credits together."
    >
      {/* Top KPI + Action Bar */}
      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-teal-200 bg-gradient-to-br from-[#101828] to-[#134E4A] p-4 text-white shadow-soft dark:border-teal-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-teal-200">Verified Learning Credits</span>
            <Coins className="h-4 w-4 text-[#22D3EE]" />
          </div>
          <p className="mt-1.5 text-2xl font-extrabold">{credits.credit_balance}</p>
          <p className="mt-1 text-[11px] text-teal-100">Awarded only after dual confirmation</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-card dark:border-slate-800 dark:bg-slate-900">
          <span className="text-xs font-semibold text-slate-500">Completed Exchanges</span>
          <p className="mt-1.5 text-2xl font-extrabold text-[#101828] dark:text-white">
            {credits.completed_exchanges}
          </p>
          <p className="mt-1 text-[11px] text-slate-500">Verified peer sessions</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-card dark:border-slate-800 dark:bg-slate-900">
          <span className="text-xs font-semibold text-slate-500">Active & Pending Swaps</span>
          <p className="mt-1.5 text-2xl font-extrabold text-[#0D9488] dark:text-[#22D3EE]">
            {exchanges.filter((e) => e.status === 'pending' || e.status === 'accepted').length}
          </p>
          <p className="mt-1 text-[11px] text-slate-500">{pendingIncomingCount} awaiting your reply</p>
        </div>

        <div className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-card dark:border-slate-800 dark:bg-slate-900">
          <div>
            <p className="text-xs font-semibold text-slate-500">Offer Your Skill</p>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
              Trade Python, UI Design, SQL &amp; more
            </p>
          </div>
          <button
            onClick={() => setCreateOpen(true)}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#0D9488] px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-[#0F766E]"
          >
            <Plus className="h-4 w-4" /> List a Skill Swap
          </button>
        </div>
      </div>

      {toast && (
        <div className="mb-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-200">
          <CheckCircle2 className="h-4 w-4 shrink-0" /> {toast}
        </div>
      )}

      {error && (
        <div className="mb-4 flex items-center justify-between rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700 dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-200">
          <span>{error}</span>
          <button onClick={() => setError('')} aria-label="Dismiss error">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex rounded-xl bg-white p-1 shadow-card dark:bg-slate-900">
          <button
            onClick={() => setTab('marketplace')}
            className={`rounded-lg px-4 py-2 text-xs font-bold transition ${
              tab === 'marketplace' ? 'bg-[#0D9488] text-white' : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            Marketplace ({listings.length})
          </button>
          <button
            onClick={() => setTab('exchanges')}
            className={`rounded-lg px-4 py-2 text-xs font-bold transition ${
              tab === 'exchanges' ? 'bg-[#0D9488] text-white' : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            Exchanges & Status ({exchanges.length})
          </button>
          <button
            onClick={() => setTab('mine')}
            className={`rounded-lg px-4 py-2 text-xs font-bold transition ${
              tab === 'mine' ? 'bg-[#0D9488] text-white' : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            My Listings & Credits ({credits.credit_balance})
          </button>
        </div>
      </div>

      {/* TAB 1: MARKETPLACE */}
      {tab === 'marketplace' && (
        <>
          <div className="mb-5 grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-card dark:border-slate-800 dark:bg-slate-900 sm:grid-cols-2 lg:grid-cols-5">
            <div className="relative lg:col-span-2">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                aria-label="Search skill swaps"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && loadAll()}
                placeholder="Search Python, UI Design, student name..."
                className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] py-2 pl-9 pr-3 text-xs outline-none focus:border-[#0D9488] dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <input
              aria-label="Filter by skill"
              value={skillFilter}
              onChange={(e) => setSkillFilter(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && loadAll()}
              placeholder="Skill filter (e.g. React)"
              className="rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs outline-none focus:border-[#0D9488] dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />

            <select
              aria-label="Filter by teaching level"
              value={levelFilter}
              onChange={(e) => setLevelFilter(e.target.value)}
              className="rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs font-medium dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              <option value="all">All Levels</option>
              <option value="Beginner">Beginner</option>
              <option value="Intermediate">Intermediate</option>
              <option value="Advanced">Advanced</option>
            </select>

            <div className="flex gap-2">
              <select
                aria-label="Filter by availability"
                value={availFilter}
                onChange={(e) => setAvailFilter(e.target.value)}
                className="flex-1 rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs font-medium dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                <option value="all">All Availability</option>
                <option value="Weekends">Weekends</option>
                <option value="Weekdays Evening">Weekdays Evening</option>
                <option value="Flexible">Flexible</option>
                <option value="Mornings">Mornings</option>
              </select>
              <button
                onClick={loadAll}
                className="rounded-xl bg-[#101828] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0D9488]"
              >
                Go
              </button>
            </div>
          </div>

          {loading ? (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-56 animate-pulse rounded-2xl bg-slate-200 dark:bg-slate-800" />
              ))}
            </div>
          ) : listings.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center dark:border-slate-700 dark:bg-slate-900">
              <ArrowLeftRight className="mx-auto h-9 w-9 text-slate-400" />
              <h3 className="mt-3 text-sm font-bold">No matching skill swaps found</h3>
              <p className="mt-1 text-xs text-slate-500">
                Try clearing your filters or post a new Skill Swap listing!
              </p>
            </div>
          ) : (
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {listings.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-card transition hover:border-[#0D9488]/50 dark:border-slate-800 dark:bg-slate-900"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-bold text-[#101828] dark:text-white">{item.student_name}</p>
                        <p className="text-[11px] text-slate-500">{item.education || 'Student'}</p>
                      </div>
                      <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 px-2.5 py-0.5 text-[11px] font-bold text-[#0D9488] dark:bg-teal-950 dark:text-[#22D3EE]">
                        <Award className="h-3 w-3" /> {item.learning_credits} cr
                      </span>
                    </div>

                    <div className="mt-4 grid grid-cols-2 gap-2.5 rounded-xl bg-[#F8FAFC] p-3 dark:bg-slate-800/70">
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-600">Can Teach</p>
                        <p className="mt-0.5 text-xs font-bold text-[#101828] dark:text-white">{item.teach_skill}</p>
                        <span className="text-[10px] text-slate-500">{item.teach_level}</span>
                      </div>
                      <div className="border-l border-slate-200 pl-2.5 dark:border-slate-700">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-sky-600">Wants to Learn</p>
                        <p className="mt-0.5 text-xs font-bold text-[#101828] dark:text-white">{item.learn_skill}</p>
                        <span className="text-[10px] text-slate-500">{item.learn_level}</span>
                      </div>
                    </div>

                    <p className="mt-3 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                      {item.description || 'Open to structured peer learning sessions and code/design reviews.'}
                    </p>
                  </div>

                  <div className="mt-4 border-t border-slate-100 pt-3.5 dark:border-slate-800">
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5 text-[#0D9488]" /> {item.availability}
                      </span>
                      <span>{item.session_format} • {item.completed_swaps} swap(s)</span>
                    </div>

                    {item.is_mine ? (
                      <span className="block w-full rounded-xl border border-slate-200 py-2 text-center text-xs font-semibold text-slate-500 dark:border-slate-700">
                        Your Active Listing
                      </span>
                    ) : item.has_active_proposal ? (
                      <button
                        onClick={() => setTab('exchanges')}
                        className="w-full rounded-xl bg-slate-100 py-2.5 text-xs font-semibold text-[#0D9488] dark:bg-slate-800"
                      >
                        Proposal Active — View Status →
                      </button>
                    ) : (
                      <button
                        onClick={() => {
                          setProposeTarget(item);
                          setOfferedSkill(item.learn_skill);
                          setProposedSchedule(item.availability);
                          setProposalMessage('');
                        }}
                        className="w-full rounded-xl bg-[#101828] py-2.5 text-xs font-semibold text-white transition hover:bg-[#0D9488] dark:bg-[#0D9488] dark:hover:bg-[#0F766E]"
                      >
                        Propose Exchange
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {/* TAB 2: EXCHANGES & STATUS */}
      {tab === 'exchanges' && (
        <div className="space-y-4">
          {exchanges.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center dark:border-slate-700 dark:bg-slate-900">
              <ArrowLeftRight className="mx-auto h-9 w-9 text-slate-400" />
              <h3 className="mt-3 text-sm font-bold">No skill exchanges yet</h3>
              <p className="mt-1 text-xs text-slate-500">Browse the Marketplace to propose your first peer skill swap.</p>
            </div>
          ) : (
            exchanges.map((ex) => (
              <div
                key={ex.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-bold uppercase text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                        {ex.direction === 'incoming' ? 'Incoming Request' : 'Outgoing Proposal'}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase ${
                          ex.status === 'completed'
                            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                            : ex.status === 'accepted'
                            ? 'bg-teal-50 text-[#0D9488] dark:bg-teal-950 dark:text-[#22D3EE]'
                            : ex.status === 'pending'
                            ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                            : 'bg-slate-100 text-slate-500 dark:bg-slate-800'
                        }`}
                      >
                        {ex.status}
                      </span>
                      {ex.credits_awarded && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                          <ShieldCheck className="h-3.5 w-3.5" /> +{ex.credit_amount} Verified Credits Awarded
                        </span>
                      )}
                    </div>

                    <h3 className="text-base font-bold text-[#101828] dark:text-white">
                      {ex.proposer_name} ({ex.offered_skill}) ↔ {ex.recipient_name} ({ex.requested_skill})
                    </h3>
                    <p className="text-xs text-slate-500">Schedule: {ex.proposed_schedule}</p>
                    {ex.message && (
                      <p className="text-xs italic text-slate-600 dark:text-slate-300">&ldquo;{ex.message}&rdquo;</p>
                    )}

                    {ex.status === 'accepted' && (
                      <div className="mt-2 flex flex-wrap gap-3 text-[11px]">
                        <span className={ex.proposer_confirmed ? 'font-bold text-emerald-600' : 'text-slate-500'}>
                          {ex.proposer_confirmed ? '✓' : '○'} {ex.proposer_name} confirmed
                        </span>
                        <span className={ex.recipient_confirmed ? 'font-bold text-emerald-600' : 'text-slate-500'}>
                          {ex.recipient_confirmed ? '✓' : '○'} {ex.recipient_name} confirmed
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {ex.status === 'pending' && ex.direction === 'incoming' && (
                      <>
                        <button
                          disabled={actionBusyId === ex.id}
                          onClick={() => handleExchangeAction(ex.id, 'accept')}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-[#0D9488] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F766E] disabled:opacity-60"
                        >
                          <CheckCircle2 className="h-4 w-4" /> Accept
                        </button>
                        <button
                          disabled={actionBusyId === ex.id}
                          onClick={() => handleExchangeAction(ex.id, 'decline')}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 px-4 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 disabled:opacity-60"
                        >
                          <XCircle className="h-4 w-4" /> Decline
                        </button>
                      </>
                    )}

                    {ex.status === 'pending' && ex.direction === 'outgoing' && (
                      <button
                        disabled={actionBusyId === ex.id}
                        onClick={() => handleExchangeAction(ex.id, 'cancel')}
                        className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700"
                      >
                        Cancel Proposal
                      </button>
                    )}

                    {ex.status === 'accepted' && !ex.my_confirmed && (
                      <button
                        disabled={actionBusyId === ex.id}
                        onClick={() => handleExchangeAction(ex.id, 'confirm')}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#101828] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#0D9488] disabled:opacity-60"
                      >
                        <ShieldCheck className="h-4 w-4 text-[#22D3EE]" /> Confirm Completion (+{ex.credit_amount} cr)
                      </button>
                    )}

                    {ex.status === 'accepted' && ex.my_confirmed && !ex.partner_confirmed && (
                      <span className="rounded-xl bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-700">
                        You confirmed • Waiting for partner
                      </span>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* TAB 3: MY LISTINGS & CREDITS */}
      {tab === 'mine' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-6">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#101828] dark:text-white">My Skill Swap Listings</h3>
              <button
                onClick={() => setCreateOpen(true)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#0D9488] hover:underline"
              >
                <Plus className="h-3.5 w-3.5" /> New Listing
              </button>
            </div>
            {myListings.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-xs text-slate-500 dark:border-slate-700 dark:bg-slate-900">
                You haven&apos;t posted a skill swap listing yet.
              </div>
            ) : (
              myListings.map((l) => (
                <div key={l.id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-card dark:border-slate-800 dark:bg-slate-900">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-bold text-[#101828] dark:text-white">
                        Teach {l.teach_skill} ({l.teach_level}) ↔ Learn {l.learn_skill}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">{l.availability} • {l.session_format}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleToggleMyListing(l)}
                        className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold ${
                          l.is_active ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'
                        }`}
                      >
                        {l.is_active ? 'Active' : 'Paused'}
                      </button>
                      <button
                        onClick={() => handleDeleteMyListing(l.id)}
                        aria-label="Delete listing"
                        className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card dark:border-slate-800 dark:bg-slate-900 lg:col-span-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
              <h3 className="text-base font-bold text-[#101828] dark:text-white">Verified Credit Ledger</h3>
              <span className="rounded-full bg-teal-50 px-3 py-1 text-xs font-extrabold text-[#0D9488]">
                Balance: {credits.credit_balance} Credits
              </span>
            </div>
            {credits.transactions.length === 0 ? (
              <p className="py-8 text-center text-xs text-slate-500">
                Complete a two-sided Skill Swap to earn your first +10 verified learning credits.
              </p>
            ) : (
              <div className="mt-3 space-y-2.5">
                {credits.transactions.map((tx) => (
                  <div key={tx.id} className="flex items-center justify-between rounded-xl bg-[#F8FAFC] p-3 text-xs dark:bg-slate-800/60">
                    <div>
                      <p className="font-semibold text-[#101828] dark:text-white">{tx.reason}</p>
                      <p className="text-[11px] text-slate-400">
                        {tx.created_at ? new Date(tx.created_at).toLocaleDateString() : 'Verified'}
                      </p>
                    </div>
                    <span className="font-extrabold text-emerald-600">+{tx.amount} cr</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Create Listing Modal */}
      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl dark:bg-slate-900">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
              <h3 className="text-lg font-bold text-[#101828] dark:text-white">Post a Skill Swap Listing</h3>
              <button onClick={() => setCreateOpen(false)} aria-label="Close">
                <X className="h-5 w-5 text-slate-400" />
              </button>
            </div>
            <form onSubmit={handleCreateListing} className="mt-4 space-y-3.5">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300">Skill You Can Teach</label>
                  <input
                    required
                    value={newListing.teach_skill}
                    onChange={(e) => setNewListing({ ...newListing, teach_skill: e.target.value })}
                    placeholder="e.g., Python"
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300">Your Proficiency Level</label>
                  <select
                    value={newListing.teach_level}
                    onChange={(e) => setNewListing({ ...newListing, teach_level: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                  >
                    <option>Beginner</option>
                    <option>Intermediate</option>
                    <option>Advanced</option>
                  </select>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300">Skill You Want to Learn</label>
                  <input
                    required
                    value={newListing.learn_skill}
                    onChange={(e) => setNewListing({ ...newListing, learn_skill: e.target.value })}
                    placeholder="e.g., UI Design"
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300">Desired Target Level</label>
                  <select
                    value={newListing.learn_level}
                    onChange={(e) => setNewListing({ ...newListing, learn_level: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                  >
                    <option>Beginner</option>
                    <option>Intermediate</option>
                    <option>Advanced</option>
                  </select>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300">Availability</label>
                  <select
                    value={newListing.availability}
                    onChange={(e) => setNewListing({ ...newListing, availability: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                  >
                    <option>Weekends</option>
                    <option>Weekdays Evening</option>
                    <option>Flexible</option>
                    <option>Mornings</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300">Session Format</label>
                  <select
                    value={newListing.session_format}
                    onChange={(e) => setNewListing({ ...newListing, session_format: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                  >
                    <option>1-on-1 Video</option>
                    <option>Pair Coding</option>
                    <option>Async + Review</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300">Session Notes</label>
                <textarea
                  rows={3}
                  value={newListing.description}
                  onChange={(e) => setNewListing({ ...newListing, description: e.target.value })}
                  placeholder="Describe what topics you can cover and what you'd like to learn..."
                  className="mt-1 w-full rounded-xl border border-slate-200 p-3 text-xs dark:border-slate-700 dark:bg-slate-800"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setCreateOpen(false)} className="rounded-xl border px-4 py-2 text-xs font-semibold">
                  Cancel
                </button>
                <button type="submit" disabled={creating} className="rounded-xl bg-[#0D9488] px-4 py-2 text-xs font-semibold text-white">
                  {creating ? 'Publishing...' : 'Publish Listing'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Propose Exchange Modal */}
      {proposeTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl dark:bg-slate-900">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
              <h3 className="text-base font-bold text-[#101828] dark:text-white">
                Propose Skill Exchange with {proposeTarget.student_name}
              </h3>
              <button onClick={() => setProposeTarget(null)} aria-label="Close">
                <X className="h-5 w-5 text-slate-400" />
              </button>
            </div>
            <form onSubmit={handlePropose} className="mt-4 space-y-3">
              <p className="rounded-xl bg-teal-50 p-3 text-xs text-[#0D9488] dark:bg-teal-950/50 dark:text-[#22D3EE]">
                They teach <strong>{proposeTarget.teach_skill}</strong> ({proposeTarget.teach_level}) and want to learn <strong>{proposeTarget.learn_skill}</strong>.
              </p>
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300">Skill You Will Teach in Return</label>
                <input
                  required
                  value={offeredSkill}
                  onChange={(e) => setOfferedSkill(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300">Proposed Schedule</label>
                <input
                  required
                  value={proposedSchedule}
                  onChange={(e) => setProposedSchedule(e.target.value)}
                  placeholder="e.g., Weekends • Sat 4 PM"
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300">Message</label>
                <textarea
                  rows={3}
                  value={proposalMessage}
                  onChange={(e) => setProposalMessage(e.target.value)}
                  placeholder="Introduce yourself and suggest a first session plan..."
                  className="mt-1 w-full rounded-xl border border-slate-200 p-3 text-xs dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setProposeTarget(null)} className="rounded-xl border px-4 py-2 text-xs font-semibold">
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={proposing}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#0D9488] px-4 py-2 text-xs font-semibold text-white"
                >
                  <Send className="h-3.5 w-3.5" /> {proposing ? 'Sending...' : 'Send Proposal'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};
