import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Download,
  FileText,
  Loader2,
  Mail,
  Plus,
  Save,
  Send,
  Settings2,
  Trash2,
  Upload,
  Users,
  XCircle,
} from 'lucide-react';
import { apiFetch } from '../../lib/api';
import RichEditor from '../../components/admin/RichEditor';

const EMPTY_CAMPAIGN = {
  id: null,
  subject: '',
  preview_text: '',
  content_html: '',
  segment_tag: '',
};

export default function AdminMailingListPage() {
  const [tab, setTab] = useState('campaigns');
  const [statusData, setStatusData] = useState(null);
  const [campaigns, setCampaigns] = useState([]);
  const [subscribers, setSubscribers] = useState([]);
  const [publishedPosts, setPublishedPosts] = useState([]);
  const [draft, setDraft] = useState(EMPTY_CAMPAIGN);
  const [settings, setSettings] = useState(null);

  const [subFilter, setSubFilter] = useState('all');
  const [subSearch, setSubSearch] = useState('');
  const [newSub, setNewSub] = useState({ email: '', name: '', tags: '' });
  const [importText, setImportText] = useState('');
  const [importTag, setImportTag] = useState('');
  const [testEmailTo, setTestEmailTo] = useState('ashishjain76@gmail.com');

  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  async function loadAll() {
    try {
      const [stRes, campRes, subRes, postRes] = await Promise.all([
        apiFetch('/api/admin/mailing/status'),
        apiFetch('/api/admin/mailing/campaigns'),
        apiFetch('/api/admin/mailing/subscribers'),
        apiFetch('/api/admin/posts?type=post&status=published').catch(() => ({ posts: [] })),
      ]);
      setStatusData(stRes);
      setSettings(stRes.settings);
      setCampaigns(campRes.campaigns || []);
      setSubscribers(subRes.subscribers || []);
      setPublishedPosts(postRes.posts || []);
    } catch (e) {
      setErr(e.message);
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  async function handleLoadFromPost(postId) {
    if (!postId) return;
    setMsg('');
    setErr('');
    try {
      const res = await apiFetch(`/api/admin/mailing/campaigns/from-post/${postId}`, { method: 'POST' });
      setDraft({ id: null, ...res.draft });
      setMsg('Loaded blog post into newsletter composer. Edit or send a test email below.');
    } catch (e) {
      setErr(e.message);
    }
  }

  async function saveDraft() {
    setBusy(true);
    setMsg('');
    setErr('');
    try {
      const res = draft.id
        ? await apiFetch(`/api/admin/mailing/campaigns/${draft.id}`, { method: 'PUT', body: JSON.stringify(draft) })
        : await apiFetch('/api/admin/mailing/campaigns', { method: 'POST', body: JSON.stringify(draft) });
      setDraft(res.campaign);
      setMsg('Campaign draft saved.');
      await loadAll();
      return res.campaign;
    } catch (e) {
      setErr(e.message);
      return null;
    } finally {
      setBusy(false);
    }
  }

  async function sendTestEmail(useDraft = true) {
    setBusy(true);
    setMsg('');
    setErr('');
    try {
      const payload = useDraft
        ? { to: testEmailTo, subject: draft.subject, preview_text: draft.preview_text, content_html: draft.content_html }
        : { to: testEmailTo };
      const res = await apiFetch('/api/admin/mailing/test-email', { method: 'POST', body: JSON.stringify(payload) });
      setMsg(`Test email delivered to ${res.to} via ${res.provider.toUpperCase()}!`);
    } catch (e) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  }

  async function broadcastCampaign(campaignId) {
    let targetId = campaignId || draft.id;
    if (!targetId) {
      const saved = await saveDraft();
      if (!saved) return;
      targetId = saved.id;
    }
    if (!window.confirm('Send this newsletter campaign to all matching active subscribers now?')) return;

    setBusy(true);
    setMsg('');
    setErr('');
    try {
      const res = await apiFetch(`/api/admin/mailing/campaigns/${targetId}/send`, { method: 'POST' });
      const c = res.campaign;
      setMsg(`Broadcast complete (${c.status}): ${c.sent_count}/${c.recipient_count} delivered${c.failed_count ? `, ${c.failed_count} failed` : ''}.`);
      await loadAll();
    } catch (e) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleAddSubscriber(e) {
    e.preventDefault();
    setMsg('');
    setErr('');
    try {
      await apiFetch('/api/admin/mailing/subscribers', { method: 'POST', body: JSON.stringify(newSub) });
      setNewSub({ email: '', name: '', tags: '' });
      setMsg('Subscriber added & synced.');
      loadAll();
    } catch (e2) {
      setErr(e2.message);
    }
  }

  async function handleBulkImport() {
    setBusy(true);
    setMsg('');
    setErr('');
    try {
      const res = await apiFetch('/api/admin/mailing/subscribers/import', {
        method: 'POST',
        body: JSON.stringify({ rawText: importText, defaultTag: importTag }),
      });
      setImportText('');
      setMsg(`Imported ${res.imported} subscribers (${res.skipped} skipped).`);
      loadAll();
    } catch (e) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  }

  async function saveProviderSettings() {
    setBusy(true);
    setMsg('');
    setErr('');
    try {
      await apiFetch('/api/admin/settings/mailing', { method: 'PUT', body: JSON.stringify({ value: settings }) });
      setMsg('Mailing list provider & welcome email settings saved.');
      await loadAll();
    } catch (e) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  }

  function exportCsv() {
    const rows = [
      ['Email', 'Name', 'Status', 'Tags', 'Source', 'Joined'],
      ...subscribers.map((s) => [s.email, s.name, s.status, (s.tags || []).join(';'), s.source, s.created_at]),
    ];
    const csv = rows.map((r) => r.map((v) => `"${String(v || '').replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'mailing-list-subscribers.csv';
    a.click();
  }

  const stats = statusData?.stats || {};
  const envStatus = statusData?.envStatus || {};
  const filteredSubs = subscribers.filter((s) => {
    if (subFilter !== 'all' && s.status !== subFilter) return false;
    if (subSearch.trim()) {
      const q = subSearch.trim().toLowerCase();
      return s.email.toLowerCase().includes(q) || (s.name || '').toLowerCase().includes(q);
    }
    return true;
  });

  return (
    <div className="space-y-6 max-w-6xl">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Mailing List Studio</h1>
          <p className="text-sm text-slate-500">
            Manage subscribers, turn blog posts into newsletters, send campaigns, and sync with Brevo, Resend, MailerLite, or SMTP.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {[
            { id: 'campaigns', label: 'Campaigns', icon: Send },
            { id: 'subscribers', label: `Subscribers (${stats.active_subscribers ?? 0})`, icon: Users },
            { id: 'settings', label: 'Provider & Welcome Email', icon: Settings2 },
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 ${
                tab === id ? 'bg-blue-600 text-white' : 'border border-slate-300 dark:border-slate-700'
              }`}
            >
              <Icon className="w-4 h-4" /> {label}
            </button>
          ))}
        </div>
      </div>

      {/* KPI Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <div className="text-[11px] uppercase tracking-wider text-slate-500 font-semibold">Active Subscribers</div>
          <div className="mt-1 text-2xl font-bold text-emerald-500">{stats.active_subscribers ?? 0}</div>
        </div>
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <div className="text-[11px] uppercase tracking-wider text-slate-500 font-semibold">Unsubscribed</div>
          <div className="mt-1 text-2xl font-bold">{stats.unsubscribed_count ?? 0}</div>
        </div>
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <div className="text-[11px] uppercase tracking-wider text-slate-500 font-semibold">Campaigns Sent</div>
          <div className="mt-1 text-2xl font-bold">{stats.total_campaigns ?? 0}</div>
        </div>
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <div className="text-[11px] uppercase tracking-wider text-slate-500 font-semibold">Active Provider</div>
          <div className="mt-1 text-base font-bold uppercase flex items-center gap-1.5">
            {settings?.provider || 'brevo'}
            {envStatus[settings?.provider] ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-500" title="API Key / SMTP Configured" />
            ) : (
              <XCircle className="w-4 h-4 text-amber-500" title="Add key in Render Env Vars" />
            )}
          </div>
        </div>
      </div>

      {msg && <div className="p-3 rounded-xl bg-emerald-500/15 text-emerald-500 text-sm">{msg}</div>}
      {err && <div className="p-3 rounded-xl bg-rose-500/15 text-rose-500 text-sm">{err}</div>}

      {/* TAB 1: CAMPAIGN COMPOSER & HISTORY */}
      {tab === 'campaigns' && (
        <div className="grid lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-bold flex items-center gap-2">
                <Mail className="w-4 h-4 text-blue-500" />
                {draft.id ? 'Edit Campaign Draft' : 'Compose Newsletter Campaign'}
              </h2>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value=""
                  onChange={(e) => handleLoadFromPost(e.target.value)}
                  className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5 text-xs font-semibold max-w-[240px]"
                >
                  <option value="">Import from Published Blog Post...</option>
                  {publishedPosts.map((p) => (
                    <option key={p.id} value={p.id}>{p.title}</option>
                  ))}
                </select>
                {draft.id && (
                  <button
                    type="button"
                    onClick={() => setDraft(EMPTY_CAMPAIGN)}
                    className="text-xs text-slate-500 hover:underline"
                  >
                    + New Blank
                  </button>
                )}
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <input
                placeholder="Email Subject Line *"
                value={draft.subject}
                onChange={(e) => setDraft({ ...draft, subject: e.target.value })}
                className="sm:col-span-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3.5 py-2.5 text-sm font-semibold"
              />
              <input
                placeholder="Inbox Preview Text (optional)"
                value={draft.preview_text}
                onChange={(e) => setDraft({ ...draft, preview_text: e.target.value })}
                className="rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3.5 py-2 text-xs"
              />
              <input
                placeholder="Segment Tag (leave blank for ALL active subscribers)"
                value={draft.segment_tag}
                onChange={(e) => setDraft({ ...draft, segment_tag: e.target.value })}
                className="rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3.5 py-2 text-xs"
              />
            </div>

            <div className="text-[11px] text-slate-500">
              Tip: Use <code className="font-mono">{'{{name}}'}</code> anywhere in the body to personalize by subscriber first name. A branded header and 1-click Unsubscribe footer are added automatically.
            </div>

            <RichEditor value={draft.content_html} onChange={(html) => setDraft((d) => ({ ...d, content_html: html }))} />

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200 dark:border-slate-800">
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="email"
                  value={testEmailTo}
                  onChange={(e) => setTestEmailTo(e.target.value)}
                  placeholder="Test recipient email"
                  className="rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-xs w-52"
                />
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => sendTestEmail(true)}
                  className="px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  Send Test
                </button>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={saveDraft}
                  className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5"
                >
                  <Save className="w-4 h-4" /> Save Draft
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => broadcastCampaign(draft.id)}
                  className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 disabled:opacity-60"
                >
                  {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                  Broadcast to Subscribers
                </button>
              </div>
            </div>
          </div>

          <div className="lg:col-span-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
            <h3 className="font-bold text-sm uppercase tracking-wider text-slate-500">Campaign History</h3>
            {campaigns.length === 0 ? (
              <p className="text-xs text-slate-500">No campaigns created yet.</p>
            ) : (
              <div className="space-y-3">
                {campaigns.map((c) => (
                  <div key={c.id} className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => setDraft(c)}
                        className="text-left font-semibold text-sm hover:text-blue-500 line-clamp-2"
                      >
                        {c.subject}
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await apiFetch(`/api/admin/mailing/campaigns/${c.id}`, { method: 'DELETE' });
                          loadAll();
                        }}
                        className="text-rose-500 p-1 shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-slate-500">
                      <span className={`px-2 py-0.5 rounded-full font-semibold uppercase ${
                        c.status === 'sent' ? 'bg-emerald-500/15 text-emerald-500'
                          : c.status === 'failed' ? 'bg-rose-500/15 text-rose-500'
                          : 'bg-amber-500/15 text-amber-500'
                      }`}>
                        {c.status}
                      </span>
                      <span>{c.sent_count}/{c.recipient_count} sent</span>
                    </div>
                    {c.last_error && <div className="text-[11px] text-rose-400 truncate" title={c.last_error}>{c.last_error}</div>}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: SUBSCRIBERS + BULK IMPORT */}
      {tab === 'subscribers' && (
        <div className="space-y-6">
          <div className="grid lg:grid-cols-2 gap-6">
            <form onSubmit={handleAddSubscriber} className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
              <h2 className="font-bold text-sm">Add Subscriber Manually</h2>
              <div className="grid sm:grid-cols-2 gap-2.5">
                <input required type="email" placeholder="Email address *" value={newSub.email} onChange={(e) => setNewSub({ ...newSub, email: e.target.value })} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm" />
                <input placeholder="Name (optional)" value={newSub.name} onChange={(e) => setNewSub({ ...newSub, name: e.target.value })} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm" />
              </div>
              <div className="flex gap-2">
                <input placeholder="Tags (comma separated, e.g. vip, ai-reader)" value={newSub.tags} onChange={(e) => setNewSub({ ...newSub, tags: e.target.value })} className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-xs" />
                <button className="px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold inline-flex items-center gap-1 shrink-0">
                  <Plus className="w-3.5 h-3.5" /> Add
                </button>
              </div>
            </form>

            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
              <h2 className="font-bold text-sm">Bulk Import (CSV or 1 Email per Line)</h2>
              <textarea
                rows={3}
                placeholder={'alice@example.com, Alice\nbob@company.com, Bob'}
                value={importText}
                onChange={(e) => setImportText(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-xs font-mono"
              />
              <div className="flex gap-2">
                <input placeholder="Optional tag for imported batch" value={importTag} onChange={(e) => setImportTag(e.target.value)} className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-1.5 text-xs" />
                <button type="button" disabled={busy} onClick={handleBulkImport} className="px-4 py-1.5 rounded-xl bg-slate-900 dark:bg-slate-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 shrink-0">
                  <Upload className="w-3.5 h-3.5" /> Import
                </button>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
            <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-2">
                <input
                  placeholder="Search email or name..."
                  value={subSearch}
                  onChange={(e) => setSubSearch(e.target.value)}
                  className="rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-1.5 text-xs"
                />
                <select value={subFilter} onChange={(e) => setSubFilter(e.target.value)} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5 text-xs font-semibold">
                  <option value="all">All Statuses</option>
                  <option value="active">Active</option>
                  <option value="unsubscribed">Unsubscribed</option>
                </select>
              </div>
              <button onClick={exportCsv} className="px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-slate-800 text-white text-xs font-semibold inline-flex items-center gap-1.5">
                <Download className="w-3.5 h-3.5" /> Export CSV
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="text-xs uppercase text-slate-500 border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="p-3.5">Email &amp; Name</th>
                    <th className="p-3.5">Status</th>
                    <th className="p-3.5">Tags</th>
                    <th className="p-3.5">Source</th>
                    <th className="p-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {filteredSubs.map((s) => (
                    <tr key={s.id}>
                      <td className="p-3.5">
                        <div className="font-medium">{s.email}</div>
                        {s.name && <div className="text-xs text-slate-500">{s.name}</div>}
                      </td>
                      <td className="p-3.5">
                        <button
                          onClick={async () => {
                            await apiFetch(`/api/admin/mailing/subscribers/${s.id}`, {
                              method: 'PATCH',
                              body: JSON.stringify({ status: s.status === 'active' ? 'unsubscribed' : 'active' }),
                            });
                            loadAll();
                          }}
                          className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                            s.status === 'active' ? 'bg-emerald-500/15 text-emerald-500' : 'bg-slate-200 dark:bg-slate-800 text-slate-500'
                          }`}
                        >
                          {s.status}
                        </button>
                      </td>
                      <td className="p-3.5 text-xs text-slate-500">{(s.tags || []).join(', ') || '—'}</td>
                      <td className="p-3.5 text-xs text-slate-500">{s.source}</td>
                      <td className="p-3.5 text-right">
                        <button
                          onClick={async () => {
                            await apiFetch(`/api/admin/mailing/subscribers/${s.id}`, { method: 'DELETE' });
                            loadAll();
                          }}
                          className="p-1.5 text-rose-500"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: PROVIDER & WELCOME EMAIL SETTINGS */}
      {tab === 'settings' && settings && (
        <div className="space-y-6 max-w-4xl">
          <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-bold">Email Transport &amp; External Mailing List Sync</h2>
              <button onClick={saveProviderSettings} disabled={busy} className="px-4 py-2 rounded-xl bg-blue-600 text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5">
                <Save className="w-4 h-4" /> Save Settings
              </button>
            </div>

            <div className="flex flex-wrap gap-2 text-xs">
              {[
                { key: 'brevo', label: 'Brevo (BREVO_API_KEY)' },
                { key: 'resend', label: 'Resend (RESEND_API_KEY)' },
                { key: 'smtp', label: 'SMTP (SMTP_HOST/USER/PASS)' },
                { key: 'mailerlite', label: 'MailerLite Sync (MAILERLITE_API_KEY)' },
              ].map((p) => (
                <span
                  key={p.key}
                  className={`px-2.5 py-1 rounded-full font-semibold inline-flex items-center gap-1 ${
                    envStatus[p.key] ? 'bg-emerald-500/15 text-emerald-500' : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                  }`}
                >
                  {envStatus[p.key] ? <CheckCircle2 className="w-3.5 h-3.5" /> : <XCircle className="w-3.5 h-3.5" />}
                  {p.label}
                </span>
              ))}
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold mb-1">Active Sending Provider</label>
                <select
                  value={settings.provider}
                  onChange={(e) => setSettings({ ...settings, provider: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                >
                  <option value="brevo">Brevo API (300 emails/day free)</option>
                  <option value="resend">Resend API (3,000 emails/month free)</option>
                  <option value="smtp">Custom SMTP (Gmail App Password / Zoho / SES)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Sender Display Name</label>
                <input value={settings.fromName || ''} onChange={(e) => setSettings({ ...settings, fromName: e.target.value })} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Verified "From" Email Address</label>
                <input type="email" value={settings.fromEmail || ''} onChange={(e) => setSettings({ ...settings, fromEmail: e.target.value })} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Reply-To Email</label>
                <input type="email" value={settings.replyTo || ''} onChange={(e) => setSettings({ ...settings, replyTo: e.target.value })} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Brevo List ID (optional auto-sync)</label>
                <input placeholder="e.g. 2" value={settings.brevoListId || ''} onChange={(e) => setSettings({ ...settings, brevoListId: e.target.value })} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-xs font-mono" />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Resend Audience ID (optional auto-sync)</label>
                <input placeholder="aud_xxxxxxxx" value={settings.resendAudienceId || ''} onChange={(e) => setSettings({ ...settings, resendAudienceId: e.target.value })} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-xs font-mono" />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">MailerLite Group ID (optional auto-sync)</label>
                <input placeholder="Group ID" value={settings.mailerliteGroupId || ''} onChange={(e) => setSettings({ ...settings, mailerliteGroupId: e.target.value })} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-xs font-mono" />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Webhook URL (Zapier / Make / n8n / Listmonk)</label>
                <input placeholder="https://hooks.zapier.com/..." value={settings.webhookUrl || ''} onChange={(e) => setSettings({ ...settings, webhookUrl: e.target.value })} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-xs font-mono" />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold mb-1">Email Footer Location / Address</label>
                <input value={settings.footerAddress || ''} onChange={(e) => setSettings({ ...settings, footerAddress: e.target.value })} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm" />
              </div>
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-bold">Automated Welcome Email</h2>
              <label className="flex items-center gap-2 text-sm font-semibold">
                <input type="checkbox" checked={Boolean(settings.sendWelcomeEmail)} onChange={(e) => setSettings({ ...settings, sendWelcomeEmail: e.target.checked })} />
                Send Welcome Email on Signup
              </label>
            </div>
            <input
              placeholder="Welcome Email Subject"
              value={settings.welcomeSubject || ''}
              onChange={(e) => setSettings({ ...settings, welcomeSubject: e.target.value })}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm font-medium"
            />
            <textarea
              rows={5}
              placeholder="Welcome HTML body..."
              value={settings.welcomeHtml || ''}
              onChange={(e) => setSettings({ ...settings, welcomeHtml: e.target.value })}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-xs font-mono"
            />
            <div className="flex flex-wrap items-center gap-2">
              <input type="email" value={testEmailTo} onChange={(e) => setTestEmailTo(e.target.value)} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-xs w-56" />
              <button type="button" disabled={busy} onClick={() => sendTestEmail(false)} className="px-4 py-2 rounded-xl bg-slate-900 dark:bg-slate-800 text-white text-xs font-semibold">
                Send Connection Test Email
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
