import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Download,
  FileText,
  Loader2,
  Mail,
  MessageCircle,
  Plus,
  Save,
  Send,
  Settings2,
  Trash2,
  Upload,
  Users,
} from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { useSite } from '../../context/SiteContext';
import RichEditor from '../../components/admin/RichEditor';

const DEFAULT_INTEGRATIONS = {
  whatsapp: {
    enabled: true,
    channelUrl: '',
    channelLabel: 'Join WhatsApp Channel',
    showDirectChat: false,
    phoneNumber: '',
    prefillMessage: 'Hi! I visited your site and would like to connect.',
    position: 'right',
    showNewsletterFab: true,
    showScrollTop: true,
  },
  mailingList: {
    provider: 'none',
    fromName: 'Ashish Jain',
    fromEmail: 'ashishjain76@gmail.com',
    replyTo: 'ashishjain76@gmail.com',
    welcomeEmailEnabled: true,
    welcomeSubject: 'Welcome aboard!',
    welcomeHtml: '<p>Thanks for subscribing! Expect practical breakdowns whenever a new article drops.</p>',
    brevoApiKey: '',
    brevoListId: '',
    resendApiKey: '',
    resendAudienceId: '',
    mailchimpApiKey: '',
    mailchimpAudienceId: '',
    mailchimpServerPrefix: '',
    kitApiKey: '',
    kitFormId: '',
    smtpHost: '',
    smtpPort: 587,
    smtpSecure: false,
    smtpUser: '',
    smtpPass: '',
  },
};

export default function AdminMailingPage() {
  const { site, refreshSite } = useSite();
  const [tab, setTab] = useState('campaigns');
  const [campaigns, setCampaigns] = useState([]);
  const [subscribers, setSubscribers] = useState([]);
  const [posts, setPosts] = useState([]);
  const [integrations, setIntegrations] = useState(DEFAULT_INTEGRATIONS);
  const [envStatus, setEnvStatus] = useState({ canSendDirect: false, envSecretsPresent: {} });

  // Campaign editor state
  const [draft, setDraft] = useState({ id: null, subject: '', preview_text: '', content_html: '' });
  const [testEmailAddr, setTestEmailAddr] = useState('ashishjain76@gmail.com');
  const [importText, setImportText] = useState('');
  const [subSearch, setSubSearch] = useState('');

  const [busy, setBusy] = useState('');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  async function loadAll() {
    const [campRes, subRes, postRes, setRes, statRes] = await Promise.all([
      apiFetch('/api/admin/mailing/campaigns').catch(() => ({ campaigns: [] })),
      apiFetch('/api/admin/mailing/subscribers').catch(() => ({ subscribers: [] })),
      apiFetch('/api/admin/posts?type=post&status=published').catch(() => ({ posts: [] })),
      apiFetch('/api/admin/settings').catch(() => ({ config: {} })),
      apiFetch('/api/admin/mailing/status').catch(() => ({ canSendDirect: false, envSecretsPresent: {} })),
    ]);

    setCampaigns(campRes.campaigns || []);
    setSubscribers(subRes.subscribers || []);
    setPosts(postRes.posts || []);
    setEnvStatus(statRes);

    const savedInt = setRes.config?.integrations || {};
    setIntegrations({
      whatsapp: { ...DEFAULT_INTEGRATIONS.whatsapp, ...(savedInt.whatsapp || {}) },
      mailingList: { ...DEFAULT_INTEGRATIONS.mailingList, ...(savedInt.mailingList || {}) },
    });
  }

  useEffect(() => {
    loadAll();
  }, []);

  function loadBlogPostIntoCampaign(postId) {
    if (!postId) return;
    apiFetch(`/api/admin/posts/${postId}`).then((res) => {
      const p = res.post;
      if (!p) return;
      const origin = (site?.general?.siteUrl || window.location.origin).replace(/\/$/, '');
      const url = `${origin}/blog/${p.slug}`;
      const cover = p.cover_image
        ? `<p><img src="${p.cover_image}" alt="${p.title}" style="width:100%;border-radius:12px;" /></p>`
        : '';
      const html = `
        <h1>${p.title}</h1>
        ${cover}
        <p>${p.excerpt || ''}</p>
        <p><a href="${url}" style="display:inline-block;background:#2563eb;color:#ffffff;padding:12px 22px;border-radius:10px;text-decoration:none;font-weight:600;">Read the Full Article &rarr;</a></p>
        <hr />
        ${p.content_html || ''}
      `;
      setDraft((d) => ({
        ...d,
        subject: p.title,
        preview_text: p.excerpt || '',
        content_html: html,
      }));
      setMsg(`Loaded "${p.title}" into the campaign composer.`);
    });
  }

  async function saveDraft() {
    setBusy('save');
    setMsg('');
    setErr('');
    try {
      const res = draft.id
        ? await apiFetch(`/api/admin/mailing/campaigns/${draft.id}`, { method: 'PUT', body: JSON.stringify(draft) })
        : await apiFetch('/api/admin/mailing/campaigns', { method: 'POST', body: JSON.stringify(draft) });
      setDraft({
        id: res.campaign.id,
        subject: res.campaign.subject,
        preview_text: res.campaign.preview_text,
        content_html: res.campaign.content_html,
      });
      setMsg('Campaign draft saved.');
      await loadAll();
    } catch (e) {
      setErr(e.message);
    } finally {
      setBusy('');
    }
  }

  async function sendTest() {
    setBusy('test');
    setMsg('');
    setErr('');
    try {
      const res = await apiFetch('/api/admin/mailing/test-email', {
        method: 'POST',
        body: JSON.stringify({
          to: testEmailAddr,
          subject: draft.subject || undefined,
          preview_text: draft.preview_text || undefined,
          content_html: draft.content_html || undefined,
        }),
      });
      setMsg(`Test email sent to ${res.to} via ${res.provider.toUpperCase()}.`);
    } catch (e) {
      setErr(e.message);
    } finally {
      setBusy('');
    }
  }

  async function sendCampaignBroadcast() {
    const activeCount = subscribers.filter((s) => s.status === 'active').length;
    if (!draft.subject.trim() || !draft.content_html.trim()) {
      setErr('Add a subject and email body first.');
      return;
    }
    if (!window.confirm(`Send "${draft.subject}" to ${activeCount} active subscriber(s) right now?`)) return;

    setBusy('broadcast');
    setMsg('');
    setErr('');
    try {
      let campaignId = draft.id;
      if (!campaignId) {
        const created = await apiFetch('/api/admin/mailing/campaigns', { method: 'POST', body: JSON.stringify(draft) });
        campaignId = created.campaign.id;
      } else {
        await apiFetch(`/api/admin/mailing/campaigns/${campaignId}`, { method: 'PUT', body: JSON.stringify(draft) });
      }
      const res = await apiFetch(`/api/admin/mailing/campaigns/${campaignId}/send`, { method: 'POST' });
      setMsg(`Broadcast finished: ${res.campaign.sent_count} sent, ${res.campaign.failed_count} failed.`);
      setDraft({ id: null, subject: '', preview_text: '', content_html: '' });
      await loadAll();
    } catch (e) {
      setErr(e.message);
    } finally {
      setBusy('');
    }
  }

  async function handleBulkImport() {
    const lines = importText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    const entries = lines.map((line) => {
      const [first, second] = line.split(',').map((s) => s.trim());
      if (first.includes('@')) return { email: first, name: second || '' };
      return { email: second || '', name: first || '' };
    });
    setBusy('import');
    setMsg('');
    setErr('');
    try {
      const res = await apiFetch('/api/admin/mailing/subscribers/import', {
        method: 'POST',
        body: JSON.stringify({ entries, syncExternal: true }),
      });
      setImportText('');
      setMsg(`Imported ${res.imported} subscriber(s) (${res.skipped} invalid skipped).`);
      await loadAll();
    } catch (e) {
      setErr(e.message);
    } finally {
      setBusy('');
    }
  }

  async function saveIntegrations() {
    setBusy('config');
    setMsg('');
    setErr('');
    try {
      await apiFetch('/api/admin/settings/integrations', {
        method: 'PUT',
        body: JSON.stringify({ value: integrations }),
      });
      await refreshSite();
      await loadAll();
      setMsg('WhatsApp Channel & Mailing List settings saved live.');
    } catch (e) {
      setErr(e.message);
    } finally {
      setBusy('');
    }
  }

  function exportCsv() {
    const rows = [
      ['Email', 'Name', 'Status', 'Source', 'Joined'],
      ...subscribers.map((s) => [s.email, s.name, s.status, s.source || 'website', s.created_at]),
    ];
    const csv = rows.map((r) => r.map((v) => `"${String(v || '').replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'mailing-list-subscribers.csv';
    a.click();
  }

  const activeSubs = subscribers.filter((s) => s.status === 'active').length;
  const filteredSubs = subscribers.filter((s) => {
    if (!subSearch.trim()) return true;
    const q = subSearch.toLowerCase();
    return s.email.toLowerCase().includes(q) || (s.name || '').toLowerCase().includes(q);
  });

  const wa = integrations.whatsapp;
  const ml = integrations.mailingList;

  return (
    <div className="space-y-6 max-w-6xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Mailing List &amp; WhatsApp Channel</h1>
          <p className="text-sm text-slate-500">
            Send newsletters, manage subscribers, sync with Brevo/Resend/Mailchimp/Kit/SMTP, and configure floating WhatsApp Channel buttons.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {[
            { id: 'campaigns', label: 'Campaigns', icon: Mail },
            { id: 'subscribers', label: `Subscribers (${activeSubs})`, icon: Users },
            { id: 'whatsapp', label: 'WhatsApp & Floating', icon: MessageCircle },
            { id: 'provider', label: 'Email Provider', icon: Settings2 },
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 transition ${
                tab === id
                  ? 'bg-blue-600 text-white'
                  : 'border border-slate-300 dark:border-slate-700 hover:bg-slate-200/60 dark:hover:bg-slate-800'
              }`}
            >
              <Icon className="w-4 h-4" /> {label}
            </button>
          ))}
        </div>
      </div>

      {msg && (
        <div className="p-3.5 rounded-xl bg-emerald-500/15 text-emerald-500 text-sm flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" /> {msg}
        </div>
      )}
      {err && <div className="p-3.5 rounded-xl bg-rose-500/15 text-rose-500 text-sm">{err}</div>}

      {/* TAB 1: CAMPAIGNS COMPOSER & HISTORY */}
      {tab === 'campaigns' && (
        <div className="grid lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 space-y-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-bold text-base">Compose Newsletter Broadcast</h2>
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-slate-400" />
                <select
                  value=""
                  onChange={(e) => loadBlogPostIntoCampaign(e.target.value)}
                  className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs font-medium max-w-[230px]"
                >
                  <option value="">Load from published article...</option>
                  {posts.map((p) => (
                    <option key={p.id} value={p.id}>{p.title}</option>
                  ))}
                </select>
              </div>
            </div>

            <input
              placeholder="Email Subject Line..."
              value={draft.subject}
              onChange={(e) => setDraft({ ...draft, subject: e.target.value })}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-4 py-2.5 text-base font-semibold"
            />

            <input
              placeholder="Preview text (shown next to subject in inbox)"
              value={draft.preview_text}
              onChange={(e) => setDraft({ ...draft, preview_text: e.target.value })}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-4 py-2 text-sm"
            />

            <RichEditor value={draft.content_html} onChange={(html) => setDraft((d) => ({ ...d, content_html: html }))} />

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="email"
                  value={testEmailAddr}
                  onChange={(e) => setTestEmailAddr(e.target.value)}
                  placeholder="test@email.com"
                  className="rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-xs w-52"
                />
                <button
                  type="button"
                  onClick={sendTest}
                  disabled={busy === 'test'}
                  className="px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  {busy === 'test' ? 'Sending...' : 'Send Test'}
                </button>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={saveDraft}
                  disabled={busy === 'save'}
                  className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <Save className="w-3.5 h-3.5" /> Save Draft
                </button>
                <button
                  type="button"
                  onClick={sendCampaignBroadcast}
                  disabled={busy === 'broadcast'}
                  className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 disabled:opacity-60"
                >
                  {busy === 'broadcast' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                  Send to {activeSubs} Active Subscriber{activeSubs === 1 ? '' : 's'}
                </button>
              </div>
            </div>

            {!envStatus.canSendDirect && (
              <p className="text-xs text-amber-500">
                Tip: Configure Brevo (300 free emails/day), Resend (3,000/month), or SMTP under the <strong>Email Provider</strong> tab to send directly.
              </p>
            )}
          </div>

          <div className="lg:col-span-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-sm uppercase tracking-wider text-slate-500">Campaign History</h2>
              <button
                type="button"
                onClick={() => setDraft({ id: null, subject: '', preview_text: '', content_html: '' })}
                className="text-xs font-semibold text-blue-500 inline-flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" /> New
              </button>
            </div>

            {campaigns.length === 0 ? (
              <p className="text-xs text-slate-500">No campaigns saved or sent yet.</p>
            ) : (
              <div className="space-y-3">
                {campaigns.map((c) => (
                  <div key={c.id} className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setDraft({
                            id: c.status === 'draft' ? c.id : null,
                            subject: c.subject,
                            preview_text: c.preview_text || '',
                            content_html: c.content_html || '',
                          })
                        }
                        className="text-left font-semibold text-sm hover:text-blue-500 line-clamp-2"
                      >
                        {c.subject}
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          if (!window.confirm('Delete this campaign record?')) return;
                          await apiFetch(`/api/admin/mailing/campaigns/${c.id}`, { method: 'DELETE' });
                          loadAll();
                        }}
                        className="text-rose-500 p-1 shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-slate-500">
                      <span className={`uppercase font-bold ${c.status === 'sent' ? 'text-emerald-500' : c.status === 'failed' ? 'text-rose-500' : 'text-amber-500'}`}>
                        {c.status}
                      </span>
                      <span>
                        {c.status === 'sent'
                          ? `${c.sent_count}/${c.recipient_count} sent`
                          : new Date(c.created_at).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: SUBSCRIBERS DIRECTORY */}
      {tab === 'subscribers' && (
        <div className="grid lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
            <h2 className="font-bold text-sm uppercase tracking-wider text-slate-500">Add / Bulk Import</h2>
            <p className="text-xs text-slate-500">
              Paste one subscriber per line as <code>email</code> or <code>email, Name</code>. Automatically syncs to your connected provider.
            </p>
            <textarea
              rows={6}
              placeholder={"alex@company.com, Alex
sara@startup.io"}
              value={importText}
              onChange={(e) => setImportText(e.target.value)}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent p-3 text-xs font-mono"
            />
            <button
              type="button"
              onClick={handleBulkImport}
              disabled={busy === 'import' || !importText.trim()}
              className="w-full py-2.5 rounded-xl bg-blue-600 text-white text-xs font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-50"
            >
              <Upload className="w-4 h-4" /> {busy === 'import' ? 'Importing...' : 'Import Subscribers'}
            </button>
          </div>

          <div className="lg:col-span-8 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <input
                placeholder="Search email or name..."
                value={subSearch}
                onChange={(e) => setSubSearch(e.target.value)}
                className="rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3.5 py-2 text-sm flex-1 min-w-[180px]"
              />
              <button
                type="button"
                onClick={exportCsv}
                className="px-3.5 py-2 rounded-xl bg-slate-900 dark:bg-slate-800 text-white text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" /> Export CSV
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="text-xs uppercase text-slate-500 border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="py-3 pr-3">Subscriber</th>
                    <th className="py-3 px-2">Status</th>
                    <th className="py-3 px-2">Source</th>
                    <th className="py-3 pl-2 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {filteredSubs.map((s) => (
                    <tr key={s.id}>
                      <td className="py-3 pr-3">
                        <div className="font-medium break-all">{s.email}</div>
                        {s.name && <div className="text-xs text-slate-500">{s.name}</div>}
                      </td>
                      <td className="py-3 px-2">
                        <button
                          type="button"
                          onClick={async () => {
                            await apiFetch(`/api/admin/mailing/subscribers/${s.id}`, {
                              method: 'PATCH',
                              body: JSON.stringify({ status: s.status === 'active' ? 'unsubscribed' : 'active' }),
                            });
                            loadAll();
                          }}
                          className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                            s.status === 'active'
                              ? 'bg-emerald-500/15 text-emerald-500'
                              : 'bg-slate-200 dark:bg-slate-800 text-slate-500'
                          }`}
                        >
                          {s.status}
                        </button>
                      </td>
                      <td className="py-3 px-2 text-xs text-slate-500">{s.source || 'website'}</td>
                      <td className="py-3 pl-2 text-right">
                        <button
                          type="button"
                          onClick={async () => {
                            await apiFetch(`/api/admin/mailing/subscribers/${s.id}`, { method: 'DELETE' });
                            loadAll();
                          }}
                          className="text-rose-500 p-1.5"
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

      {/* TAB 3: WHATSAPP CHANNEL & FLOATING ACTION BUTTONS */}
      {tab === 'whatsapp' && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-6 max-w-3xl">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-bold text-lg">Floating WhatsApp Channel &amp; Quick Buttons</h2>
              <p className="text-xs text-slate-500">
                Configure the floating WhatsApp Channel button displayed across mobile, tablet, and desktop views.
              </p>
            </div>
            <button
              type="button"
              onClick={saveIntegrations}
              disabled={busy === 'config'}
              className="px-5 py-2 rounded-xl bg-blue-600 text-white text-sm font-semibold inline-flex items-center gap-2"
            >
              <Save className="w-4 h-4" /> Save Settings
            </button>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <label className="sm:col-span-2 flex items-center gap-2.5 text-sm font-semibold p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20">
              <input
                type="checkbox"
                checked={Boolean(wa.enabled)}
                onChange={(e) =>
                  setIntegrations((i) => ({ ...i, whatsapp: { ...i.whatsapp, enabled: e.target.checked } }))
                }
              />
              Enable Floating WhatsApp Channel Button
            </label>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold mb-1">WhatsApp Channel Invite URL</label>
              <input
                placeholder="https://whatsapp.com/channel/0029VaXXXXXXXXXXXXXX"
                value={wa.channelUrl || ''}
                onChange={(e) =>
                  setIntegrations((i) => ({ ...i, whatsapp: { ...i.whatsapp, channelUrl: e.target.value } }))
                }
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3.5 py-2.5 text-sm font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Button Label (Desktop)</label>
              <input
                placeholder="Join WhatsApp Channel"
                value={wa.channelLabel || ''}
                onChange={(e) =>
                  setIntegrations((i) => ({ ...i, whatsapp: { ...i.whatsapp, channelLabel: e.target.value } }))
                }
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Screen Position</label>
              <select
                value={wa.position || 'right'}
                onChange={(e) =>
                  setIntegrations((i) => ({ ...i, whatsapp: { ...i.whatsapp, position: e.target.value } }))
                }
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm"
              >
                <option value="right">Bottom Right</option>
                <option value="left">Bottom Left</option>
              </select>
            </div>
          </div>

          <div className="border-t border-slate-200 dark:border-slate-800 pt-5 space-y-4">
            <label className="flex items-center gap-2 text-sm font-semibold">
              <input
                type="checkbox"
                checked={Boolean(wa.showDirectChat)}
                onChange={(e) =>
                  setIntegrations((i) => ({ ...i, whatsapp: { ...i.whatsapp, showDirectChat: e.target.checked } }))
                }
              />
              Also show a Direct WhatsApp Chat button (optional)
            </label>

            {wa.showDirectChat && (
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold mb-1">WhatsApp Number (with country code)</label>
                  <input
                    placeholder="9198XXXXXXXX"
                    value={wa.phoneNumber || ''}
                    onChange={(e) =>
                      setIntegrations((i) => ({ ...i, whatsapp: { ...i.whatsapp, phoneNumber: e.target.value } }))
                    }
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3.5 py-2 text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Pre-filled Chat Message</label>
                  <input
                    value={wa.prefillMessage || ''}
                    onChange={(e) =>
                      setIntegrations((i) => ({ ...i, whatsapp: { ...i.whatsapp, prefillMessage: e.target.value } }))
                    }
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3.5 py-2 text-sm"
                  />
                </div>
              </div>
            )}

            <div className="flex flex-wrap gap-6 pt-2 text-sm">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={wa.showNewsletterFab !== false}
                  onChange={(e) =>
                    setIntegrations((i) => ({ ...i, whatsapp: { ...i.whatsapp, showNewsletterFab: e.target.checked } }))
                  }
                />
                Show Floating Subscribe Button
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={wa.showScrollTop !== false}
                  onChange={(e) =>
                    setIntegrations((i) => ({ ...i, whatsapp: { ...i.whatsapp, showScrollTop: e.target.checked } }))
                  }
                />
                Show Scroll-to-Top Button
              </label>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: MAILING LIST PROVIDER SETUP */}
      {tab === 'provider' && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-6 max-w-3xl">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-bold text-lg">Mailing List Provider &amp; Welcome Email</h2>
              <p className="text-xs text-slate-500">
                Connect Brevo, Resend, SMTP (Gmail/Zoho/Hostinger), Mailchimp, or Kit. API keys can be stored safely in Render Env Vars or entered here.
              </p>
            </div>
            <button
              type="button"
              onClick={saveIntegrations}
              disabled={busy === 'config'}
              className="px-5 py-2 rounded-xl bg-blue-600 text-white text-sm font-semibold inline-flex items-center gap-2"
            >
              <Save className="w-4 h-4" /> Save Provider
            </button>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold mb-1">Active Email / Mailing Provider</label>
              <select
                value={ml.provider || 'none'}
                onChange={(e) =>
                  setIntegrations((i) => ({ ...i, mailingList: { ...i.mailingList, provider: e.target.value } }))
                }
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm font-semibold"
              >
                <option value="brevo">Brevo (Recommended — Free 300 emails/day + Contacts Sync)</option>
                <option value="resend">Resend (Free 3,000 emails/month + Audiences Sync)</option>
                <option value="smtp">Custom SMTP (Gmail App Password, Zoho, Hostinger, SES)</option>
                <option value="mailchimp">Mailchimp (Auto-sync Subscribers to Mailchimp Audience)</option>
                <option value="kit">Kit / ConvertKit (Auto-sync Subscribers to Kit Form)</option>
                <option value="none">Database Only (Store in Neon + CSV Export)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Sender From Name</label>
              <input
                value={ml.fromName || ''}
                onChange={(e) =>
                  setIntegrations((i) => ({ ...i, mailingList: { ...i.mailingList, fromName: e.target.value } }))
                }
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3.5 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Verified Sender Email</label>
              <input
                type="email"
                value={ml.fromEmail || ''}
                onChange={(e) =>
                  setIntegrations((i) => ({ ...i, mailingList: { ...i.mailingList, fromEmail: e.target.value } }))
                }
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3.5 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Reply-To Email</label>
              <input
                type="email"
                value={ml.replyTo || ''}
                onChange={(e) =>
                  setIntegrations((i) => ({ ...i, mailingList: { ...i.mailingList, replyTo: e.target.value } }))
                }
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3.5 py-2 text-sm"
              />
            </div>
          </div>

          {ml.provider === 'brevo' && (
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Brevo API Key {envStatus.envSecretsPresent?.brevo && <span className="text-emerald-500">(Loaded from Render Env)</span>}
                </label>
                <input
                  type="password"
                  placeholder={envStatus.envSecretsPresent?.brevo ? 'Using BREVO_API_KEY env var' : 'xkeysib-...'}
                  value={ml.brevoApiKey || ''}
                  onChange={(e) => setIntegrations((i) => ({ ...i, mailingList: { ...i.mailingList, brevoApiKey: e.target.value } }))}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-xs font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Brevo Contact List ID (optional)</label>
                <input
                  placeholder="e.g. 2"
                  value={ml.brevoListId || ''}
                  onChange={(e) => setIntegrations((i) => ({ ...i, mailingList: { ...i.mailingList, brevoListId: e.target.value } }))}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-xs font-mono"
                />
              </div>
            </div>
          )}

          {ml.provider === 'resend' && (
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Resend API Key {envStatus.envSecretsPresent?.resend && <span className="text-emerald-500">(Loaded from Render Env)</span>}
                </label>
                <input
                  type="password"
                  placeholder={envStatus.envSecretsPresent?.resend ? 'Using RESEND_API_KEY env var' : 're_...'}
                  value={ml.resendApiKey || ''}
                  onChange={(e) => setIntegrations((i) => ({ ...i, mailingList: { ...i.mailingList, resendApiKey: e.target.value } }))}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-xs font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Resend Audience ID (optional)</label>
                <input
                  placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
                  value={ml.resendAudienceId || ''}
                  onChange={(e) => setIntegrations((i) => ({ ...i, mailingList: { ...i.mailingList, resendAudienceId: e.target.value } }))}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-xs font-mono"
                />
              </div>
            </div>
          )}

          {ml.provider === 'smtp' && (
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 grid sm:grid-cols-2 gap-3">
              <input placeholder="SMTP Host (e.g. smtp.gmail.com)" value={ml.smtpHost || ''} onChange={(e) => setIntegrations((i) => ({ ...i, mailingList: { ...i.mailingList, smtpHost: e.target.value } }))} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-xs font-mono" />
              <input type="number" placeholder="Port (587 or 465)" value={ml.smtpPort || 587} onChange={(e) => setIntegrations((i) => ({ ...i, mailingList: { ...i.mailingList, smtpPort: Number(e.target.value) || 587 } }))} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-xs font-mono" />
              <input placeholder="SMTP Username / Email" value={ml.smtpUser || ''} onChange={(e) => setIntegrations((i) => ({ ...i, mailingList: { ...i.mailingList, smtpUser: e.target.value } }))} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-xs font-mono" />
              <input type="password" placeholder={envStatus.envSecretsPresent?.smtp ? 'Using SMTP_PASS env var' : 'SMTP Password / App Password'} value={ml.smtpPass || ''} onChange={(e) => setIntegrations((i) => ({ ...i, mailingList: { ...i.mailingList, smtpPass: e.target.value } }))} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-xs font-mono" />
            </div>
          )}

          {ml.provider === 'mailchimp' && (
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 grid sm:grid-cols-3 gap-3">
              <input type="password" placeholder="Mailchimp API Key" value={ml.mailchimpApiKey || ''} onChange={(e) => setIntegrations((i) => ({ ...i, mailingList: { ...i.mailingList, mailchimpApiKey: e.target.value } }))} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-xs font-mono" />
              <input placeholder="Audience / List ID" value={ml.mailchimpAudienceId || ''} onChange={(e) => setIntegrations((i) => ({ ...i, mailingList: { ...i.mailingList, mailchimpAudienceId: e.target.value } }))} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-xs font-mono" />
              <input placeholder="Server Prefix (e.g. us21)" value={ml.mailchimpServerPrefix || ''} onChange={(e) => setIntegrations((i) => ({ ...i, mailingList: { ...i.mailingList, mailchimpServerPrefix: e.target.value } }))} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-xs font-mono" />
            </div>
          )}

          {ml.provider === 'kit' && (
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 grid sm:grid-cols-2 gap-3">
              <input type="password" placeholder="Kit API Key" value={ml.kitApiKey || ''} onChange={(e) => setIntegrations((i) => ({ ...i, mailingList: { ...i.mailingList, kitApiKey: e.target.value } }))} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-xs font-mono" />
              <input placeholder="Kit Form ID" value={ml.kitFormId || ''} onChange={(e) => setIntegrations((i) => ({ ...i, mailingList: { ...i.mailingList, kitFormId: e.target.value } }))} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-xs font-mono" />
            </div>
          )}

          <div className="border-t border-slate-200 dark:border-slate-800 pt-5 space-y-3">
            <label className="flex items-center gap-2 text-sm font-semibold">
              <input
                type="checkbox"
                checked={Boolean(ml.welcomeEmailEnabled)}
                onChange={(e) =>
                  setIntegrations((i) => ({ ...i, mailingList: { ...i.mailingList, welcomeEmailEnabled: e.target.checked } }))
                }
              />
              Send automatic Welcome Email when a new reader subscribes
            </label>

            {ml.welcomeEmailEnabled && (
              <div className="space-y-3">
                <input
                  placeholder="Welcome Email Subject"
                  value={ml.welcomeSubject || ''}
                  onChange={(e) =>
                    setIntegrations((i) => ({ ...i, mailingList: { ...i.mailingList, welcomeSubject: e.target.value } }))
                  }
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3.5 py-2 text-sm"
                />
                <textarea
                  rows={4}
                  placeholder="Welcome email HTML body..."
                  value={ml.welcomeHtml || ''}
                  onChange={(e) =>
                    setIntegrations((i) => ({ ...i, mailingList: { ...i.mailingList, welcomeHtml: e.target.value } }))
                  }
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3.5 py-2 text-xs font-mono"
                />
              </div>
            )}

            <div className="pt-2 flex flex-wrap items-center gap-2">
              <input
                type="email"
                value={testEmailAddr}
                onChange={(e) => setTestEmailAddr(e.target.value)}
                className="rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-xs w-56"
              />
              <button
                type="button"
                onClick={sendTest}
                disabled={busy === 'test'}
                className="px-4 py-2 rounded-xl border border-blue-500 text-blue-500 text-xs font-semibold hover:bg-blue-500/10"
              >
                {busy === 'test' ? 'Testing...' : 'Send Verification Test Email'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
