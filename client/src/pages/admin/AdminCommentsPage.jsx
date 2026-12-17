import React, { useEffect, useState } from 'react';
import { Check, ShieldAlert, Trash2 } from 'lucide-react';
import { apiFetch } from '../../lib/api';

export default function AdminCommentsPage() {
  const [comments, setComments] = useState([]);

  async function load() {
    const res = await apiFetch('/api/admin/crm/comments');
    setComments(res.comments || []);
  }

  useEffect(() => {
    load();
  }, []);

  async function setStatus(id, status) {
    await apiFetch(`/api/admin/crm/comments/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) });
    load();
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <h1 className="text-2xl font-bold">Comment Moderation</h1>
      {comments.length === 0 ? (
        <p className="text-sm text-slate-500">No comments to moderate.</p>
      ) : (
        <div className="space-y-3">
          {comments.map((c) => (
            <div key={c.id} className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-wrap justify-between gap-4">
              <div className="space-y-1 flex-1 min-w-[240px]">
                <div className="text-xs text-slate-500">
                  <strong className="text-slate-900 dark:text-white text-sm">{c.author_name}</strong> ({c.author_email}) on <em>{c.post_title}</em>
                </div>
                <p className="text-sm">{c.body}</p>
                <span className="inline-block text-[11px] font-semibold uppercase px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800">{c.status}</span>
              </div>
              <div className="flex items-center gap-2">
                <button onClick={() => setStatus(c.id, 'approved')} title="Approve" className="p-2 rounded-lg bg-emerald-500/15 text-emerald-500"><Check className="w-4 h-4" /></button>
                <button onClick={() => setStatus(c.id, 'spam')} title="Mark Spam" className="p-2 rounded-lg bg-amber-500/15 text-amber-500"><ShieldAlert className="w-4 h-4" /></button>
                <button
                  onClick={async () => {
                    await apiFetch(`/api/admin/crm/comments/${c.id}`, { method: 'DELETE' });
                    load();
                  }}
                  title="Delete"
                  className="p-2 rounded-lg bg-rose-500/15 text-rose-500"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
