import React, { useState } from 'react';
import { CheckCircle2, Mail } from 'lucide-react';
import { apiFetch } from '../../lib/api';

export default function NewsletterBox({
  title = 'Join the Mailing List',
  subtitle = 'Get new essays, practical templates, and curated breakdowns straight in your inbox. Zero spam.',
  buttonLabel = 'Subscribe',
  source = 'website',
  compact = false,
}) {
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [hp, setHp] = useState('');
  const [status, setStatus] = useState({ loading: false, msg: '', err: '' });

  async function handleSubmit(e) {
    e.preventDefault();
    setStatus({ loading: true, msg: '', err: '' });
    try {
      const res = await apiFetch('/api/public/newsletter', {
        method: 'POST',
        body: JSON.stringify({ email, name, source, website_hp: hp }),
      });
      setStatus({ loading: false, msg: res.message || 'Subscribed!', err: '' });
      setEmail('');
      setName('');
    } catch (err) {
      setStatus({ loading: false, msg: '', err: err.message });
    }
  }

  if (compact) {
    return (
      <form onSubmit={handleSubmit} className="space-y-2.5">
        <input type="text" tabIndex={-1} autoComplete="off" value={hp} onChange={(e) => setHp(e.target.value)} className="hidden" />
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="email"
            required
            placeholder="Your email address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="flex-1 min-w-0 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <button
            disabled={status.loading}
            className="px-4 py-2.5 rounded-xl text-sm font-semibold text-white shrink-0 disabled:opacity-60"
            style={{ backgroundColor: 'var(--accent-color)' }}
          >
            {status.loading ? '...' : buttonLabel}
          </button>
        </div>
        {status.msg && (
          <p className="text-xs text-emerald-500 inline-flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5" /> {status.msg}
          </p>
        )}
        {status.err && <p className="text-xs text-rose-500">{status.err}</p>}
      </form>
    );
  }

  return (
    <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-slate-900 text-white p-6 sm:p-10">
      <div className="max-w-2xl">
        <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-blue-400 mb-2">
          <Mail className="w-3.5 h-3.5" /> Newsletter
        </div>
        <h2 className="fluid-section-title font-bold">{title}</h2>
        {subtitle && <p className="mt-2 text-slate-300 text-sm sm:text-base">{subtitle}</p>}

        <form onSubmit={handleSubmit} className="mt-6 grid grid-cols-1 sm:grid-cols-12 gap-3">
          <input type="text" tabIndex={-1} autoComplete="off" value={hp} onChange={(e) => setHp(e.target.value)} className="hidden" />
          <input
            type="text"
            placeholder="First name (optional)"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="sm:col-span-4 rounded-xl bg-slate-800 border border-slate-700 px-4 py-3 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <input
            type="email"
            required
            placeholder="you@company.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="sm:col-span-5 rounded-xl bg-slate-800 border border-slate-700 px-4 py-3 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <button
            disabled={status.loading}
            className="sm:col-span-3 px-5 py-3 rounded-xl text-sm font-semibold text-white disabled:opacity-60"
            style={{ backgroundColor: 'var(--accent-color)' }}
          >
            {status.loading ? 'Joining...' : buttonLabel}
          </button>
        </form>

        {status.msg && (
          <p className="mt-3 text-sm text-emerald-400 inline-flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4" /> {status.msg}
          </p>
        )}
        {status.err && <p className="mt-3 text-sm text-rose-400">{status.err}</p>}
      </div>
    </div>
  );
}
