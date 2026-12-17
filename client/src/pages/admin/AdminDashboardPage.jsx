import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Eye, FileText, Heart, Mail, MessageSquare, Plus, Users } from 'lucide-react';
import { apiFetch } from '../../lib/api';

export default function AdminDashboardPage() {
  const [data, setData] = useState(null);

  useEffect(() => {
    apiFetch('/api/admin/posts/dashboard').then(setData).catch(() => {});
  }, []);

  const s = data?.stats || {};
  const cards = [
    { label: 'Published Articles', value: `${s.published_posts ?? 0} / ${s.total_posts ?? 0}`, icon: FileText },
    { label: 'Total Views', value: s.total_views ?? 0, icon: Eye },
    { label: 'Total Likes', value: s.total_likes ?? 0, icon: Heart },
    { label: 'New CRM Leads', value: `${s.new_leads ?? 0} (${s.total_leads ?? 0} total)`, icon: Users },
    { label: 'Newsletter Subs', value: s.active_subscribers ?? 0, icon: Mail },
    { label: 'Pending Comments', value: s.pending_comments ?? 0, icon: MessageSquare },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Dashboard</h1>
          <p className="text-sm text-slate-500">Overview of content performance, CRM leads, and moderation queue.</p>
        </div>
        <Link to="/admin/posts/new" className="px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-semibold inline-flex items-center gap-2 hover:bg-blue-700">
          <Plus className="w-4 h-4" /> New Article
        </Link>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {cards.map(({ label, value, icon: Icon }) => (
          <div key={label} className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex items-center justify-between">
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">{label}</div>
              <div className="mt-1 text-2xl font-bold">{value}</div>
            </div>
            <div className="w-10 h-10 rounded-xl bg-blue-600/10 text-blue-500 flex items-center justify-center">
              <Icon className="w-5 h-5" />
            </div>
          </div>
        ))}
      </div>

      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-bold">Recent CRM Inquiries</h2>
          <Link to="/admin/crm" className="text-xs font-semibold text-blue-500">Open CRM -&gt;</Link>
        </div>
        {!data?.recentLeads?.length ? (
          <p className="text-sm text-slate-500">No leads yet.</p>
        ) : (
          <div className="divide-y divide-slate-200 dark:divide-slate-800">
            {data.recentLeads.map((l) => (
              <div key={l.id} className="py-3 flex items-center justify-between text-sm">
                <div>
                  <span className="font-semibold">{l.name}</span>{' '}
                  <span className="text-slate-500">({l.email})</span>
                  <span className="ml-2 text-xs px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800">{l.inquiry_type}</span>
                </div>
                <span className="text-xs uppercase font-semibold text-blue-500">{l.status}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
