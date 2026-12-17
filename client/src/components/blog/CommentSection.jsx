import React, { useState } from 'react';
import { MessageSquare } from 'lucide-react';
import { apiFetch } from '../../lib/api';

export default function CommentSection({ postId, initialComments = [] }) {
  const [form, setForm] = useState({ author_name: '', author_email: '', body: '', website_hp: '' });
  const [status, setStatus] = useState({ loading: false, message: '', error: '' });

  async function handleSubmit(e) {
    e.preventDefault();
    setStatus({ loading: true, message: '', error: '' });
    try {
      const res = await apiFetch(`/api/public/posts/${postId}/comments`, {
        method: 'POST',
        body: JSON.stringify(form),
      });
      setStatus({ loading: false, message: res.message, error: '' });
      setForm({ author_name: '', author_email: '', body: '', website_hp: '' });
    } catch (err) {
      setStatus({ loading: false, message: '', error: err.message });
    }
  }

  return (
    <section className="mt-12 pt-8 border-t border-slate-200 dark:border-slate-800">
      <h3 className="text-2xl font-bold flex items-center gap-2 mb-6">
        <MessageSquare className="w-5 h-5" /> Discussion ({initialComments.length})
      </h3>

      {initialComments.length === 0 ? (
        <p className="text-sm text-slate-500 mb-6">No comments yet. Start the conversation below.</p>
      ) : (
        <div className="space-y-4 mb-8">
          {initialComments.map((c) => (
            <div key={c.id} className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60">
              <div className="flex items-center justify-between text-xs text-slate-500 mb-1.5">
                <strong className="text-slate-900 dark:text-slate-100 text-sm">{c.author_name}</strong>
                <span>{new Date(c.created_at).toLocaleDateString()}</span>
              </div>
              <p className="text-sm text-slate-700 dark:text-slate-300 whitespace-pre-line">{c.body}</p>
            </div>
          ))}
        </div>
      )}

      <form onSubmit={handleSubmit} className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 p-5 space-y-4">
        <h4 className="font-semibold text-sm">Leave a Comment</h4>
        {/* Honeypot anti-spam field */}
        <input
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={form.website_hp}
          onChange={(e) => setForm({ ...form, website_hp: e.target.value })}
          className="hidden"
        />
        <div className="grid sm:grid-cols-2 gap-3">
          <input
            required
            placeholder="Your name"
            value={form.author_name}
            onChange={(e) => setForm({ ...form, author_name: e.target.value })}
            className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
          />
          <input
            required
            type="email"
            placeholder="Email (never shown publicly)"
            value={form.author_email}
            onChange={(e) => setForm({ ...form, author_email: e.target.value })}
            className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
          />
        </div>
        <textarea
          required
          rows={4}
          placeholder="Add your perspective or question..."
          value={form.body}
          onChange={(e) => setForm({ ...form, body: e.target.value })}
          className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
        />
        {status.message && <p className="text-sm text-emerald-600 dark:text-emerald-400">{status.message}</p>}
        {status.error && <p className="text-sm text-rose-600 dark:text-rose-400">{status.error}</p>}
        <button
          disabled={status.loading}
          className="px-5 py-2 rounded-lg text-sm font-semibold text-white disabled:opacity-60"
          style={{ backgroundColor: 'var(--accent-color)' }}
        >
          {status.loading ? 'Posting...' : 'Post Comment'}
        </button>
      </form>
    </section>
  );
}
