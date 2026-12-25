import React, { useEffect, useState } from 'react';
import { CheckCircle2, Send } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { setPageMeta } from '../lib/seo';

export default function ContactPage() {
  const [form, setForm] = useState({
    name: '',
    email: '',
    company: '',
    inquiry_type: 'Consulting / Advisory',
    budget_range: '',
    message: '',
    website_hp: '',
  });
  const [status, setStatus] = useState({ loading: false, success: '', error: '' });

  useEffect(() => {
    setPageMeta({ title: 'Work With Me', description: 'Advisory, speaking, architecture reviews, and collaboration inquiries.' });
  }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    setStatus({ loading: true, success: '', error: '' });
    try {
      const res = await apiFetch('/api/public/leads', {
        method: 'POST',
        body: JSON.stringify({ ...form, source_page: '/contact' }),
      });
      setStatus({ loading: false, success: res.message, error: '' });
      setForm({ name: '', email: '', company: '', inquiry_type: 'Consulting / Advisory', budget_range: '', message: '', website_hp: '' });
    } catch (err) {
      setStatus({ loading: false, success: '', error: err.message });
    }
  }

  return (
    <div className="fluid-shell max-w-3xl py-8 sm:py-12">
      <h1 className="fluid-page-title font-bold tracking-tight">Work With Me</h1>
      <p className="mt-2 text-slate-600 dark:text-slate-400">
        Advisory, technical architecture reviews, speaking engagements, or leadership collaboration. Drop details below and it goes straight into my inbox.
      </p>

      <form onSubmit={handleSubmit} className="mt-8 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 space-y-5 shadow-sm">
        <input type="text" tabIndex={-1} autoComplete="off" value={form.website_hp} onChange={(e) => setForm({ ...form, website_hp: e.target.value })} className="hidden" />

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">Your Name *</label>
            <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3.5 py-2.5 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">Work Email *</label>
            <input required type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3.5 py-2.5 text-sm" />
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">Company / Organization</label>
            <input value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3.5 py-2.5 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">Inquiry Type</label>
            <select value={form.inquiry_type} onChange={(e) => setForm({ ...form, inquiry_type: e.target.value })} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm">
              <option>Consulting / Advisory</option>
              <option>AI / Architecture Review</option>
              <option>Speaking / Workshop</option>
              <option>Executive Role / Board</option>
              <option>General Inquiry</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">Timeline / Budget (Optional)</label>
          <input placeholder="e.g., Q1 2027, 4-week engagement" value={form.budget_range} onChange={(e) => setForm({ ...form, budget_range: e.target.value })} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3.5 py-2.5 text-sm" />
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">How can I help? *</label>
          <textarea required rows={5} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3.5 py-2.5 text-sm" />
        </div>

        {status.success && (
          <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 text-sm flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" /> {status.success}
          </div>
        )}
        {status.error && <div className="text-sm text-rose-500">{status.error}</div>}

        <button
          disabled={status.loading}
          className="px-6 py-3 rounded-xl text-sm font-semibold text-white inline-flex items-center gap-2"
          style={{ backgroundColor: 'var(--accent-color)' }}
        >
          <Send className="w-4 h-4" /> {status.loading ? 'Sending...' : 'Send Inquiry'}
        </button>
      </form>
    </div>
  );
}
