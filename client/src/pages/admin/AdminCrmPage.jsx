import React, { useEffect, useState } from 'react';
import { Download, Trash2 } from 'lucide-react';
import { apiFetch } from '../../lib/api';

const STATUSES = ['new', 'contacted', 'qualified', 'won', 'archived'];

export default function AdminCrmPage() {
  const [tab, setTab] = useState('leads');
  const [leads, setLeads] = useState([]);
  const [subs, setSubs] = useState([]);

  async function load() {
    const [lRes, sRes] = await Promise.all([
      apiFetch('/api/admin/crm/leads'),
      apiFetch('/api/admin/crm/subscribers'),
    ]);
    setLeads(lRes.leads || []);
    setSubs(sRes.subscribers || []);
  }

  useEffect(() => {
    load();
  }, []);

  async function updateLead(id, patch) {
    await apiFetch(`/api/admin/crm/leads/${id}`, { method: 'PATCH', body: JSON.stringify(patch) });
    load();
  }

  function exportCsv() {
    const rows = [['Email', 'Name', 'Status', 'Joined'], ...subs.map((s) => [s.email, s.name, s.status, s.created_at])];
    const csv = rows.map((r) => r.map((v) => `"${String(v || '').replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'newsletter-subscribers.csv';
    a.click();
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">CRM &amp; Subscribers</h1>
        <div className="flex gap-2">
          <button onClick={() => setTab('leads')} className={`px-4 py-2 rounded-xl text-sm font-semibold ${tab === 'leads' ? 'bg-blue-600 text-white' : 'border border-slate-300 dark:border-slate-700'}`}>
            Leads ({leads.length})
          </button>
          <button onClick={() => setTab('subs')} className={`px-4 py-2 rounded-xl text-sm font-semibold ${tab === 'subs' ? 'bg-blue-600 text-white' : 'border border-slate-300 dark:border-slate-700'}`}>
            Subscribers ({subs.length})
          </button>
        </div>
      </div>

      {tab === 'leads' ? (
        <div className="space-y-4">
          {leads.length === 0 ? (
            <p className="text-slate-500 text-sm">No consulting or contact leads yet.</p>
          ) : (
            leads.map((lead) => (
              <div key={lead.id} className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="font-bold text-base">{lead.name} <span className="font-normal text-sm text-slate-500">&lt;{lead.email}&gt;</span></div>
                    <div className="text-xs text-slate-500">{lead.company || 'Individual'} · {lead.inquiry_type} {lead.budget_range ? `· ${lead.budget_range}` : ''}</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <select
                      value={lead.status}
                      onChange={(e) => updateLead(lead.id, { status: e.target.value })}
                      className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs font-semibold uppercase"
                    >
                      {STATUSES.map((st) => <option key={st} value={st}>{st}</option>)}
                    </select>
                    <button
                      onClick={async () => {
                        await apiFetch(`/api/admin/crm/leads/${lead.id}`, { method: 'DELETE' });
                        load();
                      }}
                      className="p-1.5 text-rose-500"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                <p className="text-sm text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-950 p-3 rounded-xl">{lead.message}</p>
                <input
                  defaultValue={lead.notes}
                  placeholder="Add internal CRM note and press blur/Enter..."
                  onBlur={(e) => updateLead(lead.id, { notes: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-1.5 text-xs"
                />
              </div>
            ))
          )}
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="font-bold">Newsletter List</h2>
            <button onClick={exportCsv} className="px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-slate-800 text-white text-xs font-semibold inline-flex items-center gap-1.5">
              <Download className="w-3.5 h-3.5" /> Export CSV
            </button>
          </div>
          <div className="divide-y divide-slate-200 dark:divide-slate-800">
            {subs.map((s) => (
              <div key={s.id} className="py-2.5 flex items-center justify-between text-sm">
                <div>
                  <span className="font-medium">{s.email}</span>
                  {s.name && <span className="text-slate-500 ml-2">({s.name})</span>}
                </div>
                <span className="text-xs text-slate-500">{new Date(s.created_at).toLocaleDateString()}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
