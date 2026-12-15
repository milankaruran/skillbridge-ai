import React, { useEffect, useState } from 'react';
import { Bot, CheckCircle2, HelpCircle, Mail, Phone, Send } from 'lucide-react';
import { DashboardLayout } from '../../components/DashboardLayout';
import { apiRequest } from '../../services/api';

export const SupportCenterPage: React.FC = () => {
  const [faqs, setFaqs] = useState<Array<{ category: string; question: string; answer: string }>>([]);
  const [tickets, setTickets] = useState<any[]>([]);
  const [aiQuery, setAiQuery] = useState('');
  const [aiReply, setAiReply] = useState('');
  const [askingAi, setAskingAi] = useState(false);

  const [category, setCategory] = useState('Technical Issues');
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState('normal');
  const [submittedMsg, setSubmittedMsg] = useState('');

  const loadData = async () => {
    const [f, t] = await Promise.all([
      apiRequest<any[]>('/public/support/faqs'),
      apiRequest<any[]>('/public/support/tickets'),
    ]);
    setFaqs(f);
    setTickets(t);
  };

  useEffect(() => {
    loadData();
  }, []);

  const askAssistant = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiQuery.trim()) return;
    setAskingAi(true);
    try {
      const res = await apiRequest<{ reply: string; suggested_category: string }>('/public/support/assistant', {
        method: 'POST',
        body: JSON.stringify({ query: aiQuery }),
      });
      setAiReply(res.reply);
      if (res.suggested_category) setCategory(res.suggested_category);
    } finally {
      setAskingAi(false);
    }
  };

  const handleSubmitTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiRequest('/public/support/tickets', {
      method: 'POST',
      body: JSON.stringify({ category, subject, description, priority }),
    });
    setSubject('');
    setDescription('');
    setSubmittedMsg('Support ticket submitted! Track its live status below.');
    await loadData();
  };

  return (
    <DashboardLayout
      title="Student & User Support Centre"
      subtitle="Instant AI help desk, FAQs, ticket submission, and live complaint tracking."
    >
      <div className="grid gap-6 lg:grid-cols-12">
        {/* AI Assistant + Ticket Form */}
        <div className="space-y-6 lg:col-span-7">
          {/* AI Support Assistant */}
          <div className="rounded-2xl border border-teal-200 bg-gradient-to-br from-[#101828] to-[#134E4A] p-5 text-white shadow-soft">
            <h3 className="flex items-center gap-2 text-base font-bold">
              <Bot className="h-5 w-5 text-[#22D3EE]" /> AI Support Assistant
            </h3>
            <p className="mt-1 text-xs text-teal-100">
              Ask about assessments, project uploads, job match scoring, resumes, or certificates.
            </p>
            <form onSubmit={askAssistant} className="mt-3 flex gap-2">
              <input
                value={aiQuery}
                onChange={(e) => setAiQuery(e.target.value)}
                placeholder="Ask a question..."
                className="flex-1 rounded-xl border border-white/20 bg-white/10 px-3.5 py-2 text-xs text-white placeholder:text-slate-300 outline-none"
              />
              <button type="submit" disabled={askingAi} className="inline-flex items-center gap-1 rounded-xl bg-[#22D3EE] px-4 py-2 text-xs font-bold text-[#101828]">
                <Send className="h-3.5 w-3.5" /> {askingAi ? '...' : 'Ask'}
              </button>
            </form>
            {aiReply && (
              <div className="mt-3 rounded-xl bg-white/10 p-3.5 text-xs leading-relaxed text-slate-100">
                {aiReply}
              </div>
            )}
          </div>

          {/* Submit Support Request */}
          <form onSubmit={handleSubmitTicket} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card dark:border-slate-800 dark:bg-slate-900">
            <h3 className="text-base font-bold text-[#101828] dark:text-white">Submit a Support Ticket</h3>
            {submittedMsg && (
              <div className="mt-3 flex items-center gap-1.5 rounded-xl bg-emerald-50 p-3 text-xs font-semibold text-emerald-700">
                <CheckCircle2 className="h-4 w-4" /> {submittedMsg}
              </div>
            )}
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300">Category</label>
                <select value={category} onChange={(e) => setCategory(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800">
                  <option>Technical Issues</option>
                  <option>Course Issues</option>
                  <option>Payment Issues</option>
                  <option>Job Application Issues</option>
                  <option>Account Issues</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300">Priority</label>
                <select value={priority} onChange={(e) => setPriority(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800">
                  <option value="low">Low</option>
                  <option value="normal">Normal</option>
                  <option value="high">High</option>
                </select>
              </div>
            </div>
            <div className="mt-3">
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300">Subject</label>
              <input required value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Brief summary of your issue" className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800" />
            </div>
            <div className="mt-3">
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300">Details</label>
              <textarea required rows={3} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Describe what happened..." className="mt-1 w-full rounded-xl border border-slate-200 p-3 text-xs dark:border-slate-700 dark:bg-slate-800" />
            </div>
            <button type="submit" className="mt-4 rounded-xl bg-[#0D9488] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#0F766E]">
              Submit Ticket
            </button>
          </form>

          {/* Ticket History */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card dark:border-slate-800 dark:bg-slate-900">
            <h3 className="text-base font-bold text-[#101828] dark:text-white">Your Support Ticket History</h3>
            {tickets.length === 0 ? (
              <p className="mt-3 text-xs text-slate-500">No support tickets submitted yet.</p>
            ) : (
              <div className="mt-3 space-y-3">
                {tickets.map((t) => (
                  <div key={t.id} className="rounded-xl border border-slate-100 bg-[#F8FAFC] p-3.5 dark:border-slate-800 dark:bg-slate-800/60">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold">#{t.id} • {t.subject}</span>
                      <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                        t.status === 'resolved' ? 'bg-emerald-100 text-emerald-700' : t.status === 'in_progress' ? 'bg-amber-100 text-amber-700' : 'bg-sky-100 text-sky-700'
                      }`}>
                        {t.status.replace('_', ' ')}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-slate-500">{t.category} • Priority: {t.priority}</p>
                    <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-300">{t.description}</p>
                    {t.admin_reply && (
                      <div className="mt-2 rounded-lg bg-teal-50 p-2.5 text-xs text-[#0D9488] dark:bg-teal-950/50 dark:text-[#22D3EE]">
                        <strong>Support Response:</strong> {t.admin_reply}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* FAQs + Human Support Contact */}
        <div className="space-y-6 lg:col-span-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card dark:border-slate-800 dark:bg-slate-900">
            <h3 className="flex items-center gap-2 text-base font-bold text-[#101828] dark:text-white">
              <HelpCircle className="h-5 w-5 text-[#0D9488]" /> Frequently Asked Questions
            </h3>
            <div className="mt-4 space-y-3">
              {faqs.map((f, i) => (
                <div key={i} className="rounded-xl border border-slate-100 p-3.5 dark:border-slate-800">
                  <span className="text-[10px] font-bold uppercase text-[#0D9488]">{f.category}</span>
                  <p className="mt-0.5 text-xs font-bold text-[#101828] dark:text-white">{f.question}</p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">{f.answer}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card dark:border-slate-800 dark:bg-slate-900">
            <h3 className="text-sm font-bold text-[#101828] dark:text-white">Human Support Contact (Prototype Desk)</h3>
            <div className="mt-3 space-y-2 text-xs text-slate-600 dark:text-slate-300">
              <p className="flex items-center gap-2"><Mail className="h-4 w-4 text-[#0D9488]" /> support@skillbridge-demo.ai</p>
              <p className="flex items-center gap-2"><Phone className="h-4 w-4 text-[#0D9488]" /> +91 80-4000-2026 (Mon–Fri, 9 AM – 6 PM IST)</p>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};
