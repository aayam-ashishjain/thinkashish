import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Bell, CheckCircle2, Image as ImageIcon, Loader2, Save, Send, Sparkles, XCircle } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import RichEditor from '../../components/admin/RichEditor';
import MediaPickerModal from '../../components/admin/MediaPickerModal';
import ShareBar from '../../components/share/ShareBar';

const EMPTY_POST = {
  type: 'post',
  title: '',
  slug: '',
  excerpt: '',
  content_html: '',
  cover_image: '',
  category: 'General',
  tags: '',
  status: 'draft',
  is_featured: false,
  show_ads: true,
  seo_title: '',
  seo_description: '',
  canonical_url: '',
  og_image: '',
};

export default function AdminPostEditorPage() {
  const { id } = useParams();
  const isNew = !id || id === 'new';
  const navigate = useNavigate();
  const [form, setForm] = useState(EMPTY_POST);
  const [categories, setCategories] = useState([]);
  const [mailingInfo, setMailingInfo] = useState(null);

  const [notifyOnPublish, setNotifyOnPublish] = useState(false);
  const [notifySegment, setNotifySegment] = useState('');
  const [notifySubject, setNotifySubject] = useState('');

  const [saving, setSaving] = useState(false);
  const [broadcasting, setBroadcasting] = useState(false);
  const [generatingAi, setGeneratingAi] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [pickerTarget, setPickerTarget] = useState(null);

  useEffect(() => {
    apiFetch('/api/admin/categories')
      .then((res) => {
        const list = res.categories || [];
        setCategories(list);
        if (isNew && list.length > 0) {
          setForm((prev) => ({
            ...prev,
            category: list.some((c) => c.name === prev.category) ? prev.category : list[0].name,
          }));
        }
      })
      .catch(() => {});

    apiFetch('/api/admin/mailing/status')
      .then(setMailingInfo)
      .catch(() => {});
  }, [isNew]);

  useEffect(() => {
    if (isNew) {
      setForm(EMPTY_POST);
      setNotifyOnPublish(false);
      setNotifySegment('');
      setNotifySubject('');
      return;
    }
    apiFetch(`/api/admin/posts/${id}`)
      .then((res) => {
        const p = res.post;
        setForm({ ...p, tags: Array.isArray(p.tags) ? p.tags.join(', ') : '' });
      })
      .catch((e) => setErr(e.message));
  }, [id, isNew]);

  async function handleGenerateAiSeo() {
    setGeneratingAi(true);
    setMsg('');
    setErr('');
    try {
      const res = await apiFetch('/api/admin/ai/generate-seo', {
        method: 'POST',
        body: JSON.stringify({
          title: form.title,
          excerpt: form.excerpt,
          content_html: form.content_html,
          category: form.category,
        }),
      });
      setForm((prev) => ({
        ...prev,
        seo_title: res.seo_title || prev.seo_title,
        seo_description: res.seo_description || prev.seo_description,
        tags: res.tags_csv || (Array.isArray(res.tags) ? res.tags.join(', ') : prev.tags),
      }));
      setMsg(`AI generated SEO Title, Meta Description & Tags using ${res.model}. Review and click Save.`);
    } catch (e) {
      setErr(e.message);
    } finally {
      setGeneratingAi(false);
    }
  }

  async function submitPost({ forcePublishAndEmail = false } = {}) {
    const shouldEmail = forcePublishAndEmail || (notifyOnPublish && form.status === 'published');
    const nextStatus = forcePublishAndEmail ? 'published' : form.status;

    if (shouldEmail && form.type === 'post') {
      const count = mailingInfo?.stats?.active_subscribers ?? 0;
      const ok = window.confirm(
        `Publish this article and email ${notifySegment ? `subscribers tagged "${notifySegment}"` : `all ${count} active subscriber(s)`} now?`
      );
      if (!ok) return;
    }

    setSaving(true);
    setMsg('');
    setErr('');
    try {
      const payload = {
        ...form,
        status: nextStatus,
        tags: form.tags.split(',').map((t) => t.trim()).filter(Boolean),
        notify_subscribers: shouldEmail && form.type === 'post',
        notify_segment_tag: notifySegment,
        notify_subject: notifySubject,
      };
      const res = isNew
        ? await apiFetch('/api/admin/posts', { method: 'POST', body: JSON.stringify(payload) })
        : await apiFetch(`/api/admin/posts/${id}`, { method: 'PUT', body: JSON.stringify(payload) });

      setForm((prev) => ({ ...prev, status: res.post.status, slug: res.post.slug }));
      setNotifyOnPublish(false);

      if (res.broadcast) {
        if (res.broadcast.ok) {
          setMsg(
            `Published and emailed ${res.broadcast.sentCount}/${res.broadcast.recipientCount} subscriber(s)! Campaign logged in Mailing List Studio.`
          );
        } else {
          setMsg('Article saved & published.');
          setErr(res.broadcast.error || 'Email alert could not be sent.');
        }
      } else {
        setMsg('Saved successfully.');
      }

      if (isNew) {
        navigate(`/admin/posts/${res.post.id}`, { replace: true });
      }
    } catch (e2) {
      setErr(e2.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleSendAlertNow() {
    if (isNew || form.status !== 'published' || form.type !== 'post') return;
    const count = mailingInfo?.stats?.active_subscribers ?? 0;
    if (
      !window.confirm(
        `Send a new-post email alert for "${form.title}" to ${notifySegment ? `subscribers tagged "${notifySegment}"` : `all ${count} active subscriber(s)`}?`
      )
    ) {
      return;
    }
    setBroadcasting(true);
    setMsg('');
    setErr('');
    try {
      const res = await apiFetch(`/api/admin/posts/${id}/broadcast`, {
        method: 'POST',
        body: JSON.stringify({
          segment_tag: notifySegment,
          subject: notifySubject,
        }),
      });
      const b = res.broadcast;
      setMsg(`Broadcast complete: ${b.sentCount}/${b.recipientCount} delivered${b.failedCount ? `, ${b.failedCount} failed` : ''}.`);
    } catch (e) {
      setErr(e.message);
    } finally {
      setBroadcasting(false);
    }
  }

  const categoryOptions = Array.from(
    new Set([
      ...categories.map((c) => c.name),
      ...(form.category ? [form.category] : []),
    ])
  );
  if (categoryOptions.length === 0) categoryOptions.push('General');

  const activeProvider = mailingInfo?.settings?.provider || 'brevo';
  const providerReady = Boolean(mailingInfo?.envStatus?.[activeProvider]);
  const activeSubs = mailingInfo?.stats?.active_subscribers ?? 0;

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submitPost();
      }}
      className="space-y-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-bold">{isNew ? 'Create Post / Page' : 'Edit Content'}</h1>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleGenerateAiSeo}
            disabled={generatingAi}
            className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 hover:opacity-90 disabled:opacity-60"
          >
            {generatingAi ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            {generatingAi ? 'Generating...' : 'AI SEO & Tags'}
          </button>

          <select
            value={form.status}
            onChange={(e) => setForm({ ...form, status: e.target.value })}
            className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs sm:text-sm font-semibold"
          >
            <option value="draft">Draft</option>
            <option value="published">Published</option>
          </select>

          <button
            disabled={saving}
            className="px-4 py-2 rounded-xl bg-blue-600 text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 hover:bg-blue-700 disabled:opacity-60"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            {saving ? 'Saving...' : notifyOnPublish && form.status === 'published' && form.type === 'post' ? 'Save & Email' : 'Save'}
          </button>

          {form.type === 'post' && (
            <button
              type="button"
              disabled={saving || !form.title.trim()}
              onClick={() => submitPost({ forcePublishAndEmail: true })}
              className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 hover:bg-emerald-700 disabled:opacity-50"
              title="Publish immediately and send this article to your mailing list"
            >
              <Send className="w-4 h-4" /> Publish &amp; Email Subscribers
            </button>
          )}
        </div>
      </div>

      {msg && <div className="p-3 rounded-xl bg-emerald-500/15 text-emerald-500 text-sm">{msg}</div>}
      {err && <div className="p-3 rounded-xl bg-rose-500/15 text-rose-500 text-sm">{err}</div>}

      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 min-w-0 space-y-5">
          <input
            required
            placeholder="Headline..."
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-3 text-lg sm:text-xl font-bold"
          />

          <textarea
            rows={2}
            placeholder="Short excerpt (used in cards, RSS, email alerts, and social shares)"
            value={form.excerpt}
            onChange={(e) => setForm({ ...form, excerpt: e.target.value })}
            className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2.5 text-sm"
          />

          <RichEditor value={form.content_html} onChange={(html) => setForm((f) => ({ ...f, content_html: html }))} />

          {!isNew && form.status === 'published' && (
            <ShareBar post={{ ...form, tags: form.tags.split(',').map((t) => t.trim()).filter(Boolean) }} />
          )}
        </div>

        <div className="lg:col-span-4 min-w-0 space-y-5">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
            <h3 className="font-bold text-sm uppercase tracking-wider text-slate-500">Publishing</h3>
            <div>
              <label className="block text-xs font-semibold mb-1">Content Type</label>
              <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm">
                <option value="post">Blog Article (/blog/:slug)</option>
                <option value="page">Custom Page (/p/:slug)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">URL Slug</label>
              <input placeholder="auto-generated-from-title" value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm font-mono" />
            </div>
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-semibold">Category</label>
                <Link to="/admin/categories" className="text-[11px] font-semibold text-blue-500 hover:underline">
                  + Manage
                </Link>
              </div>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
              >
                {categoryOptions.map((cat) => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Tags (comma separated)</label>
              <input
                value={form.tags}
                onChange={(e) => setForm({ ...form, tags: e.target.value })}
                placeholder="e.g. AI, Architecture, Cloud FinOps"
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Cover Image</label>
              <div className="flex gap-2">
                <input value={form.cover_image} onChange={(e) => setForm({ ...form, cover_image: e.target.value })} placeholder="https://..." className="flex-1 min-w-0 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-xs" />
                <button type="button" onClick={() => setPickerTarget('cover_image')} className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 shrink-0">
                  <ImageIcon className="w-4 h-4" />
                </button>
              </div>
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={form.is_featured} onChange={(e) => setForm({ ...form, is_featured: e.target.checked })} />
              Pin as Featured Article
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={form.show_ads} onChange={(e) => setForm({ ...form, show_ads: e.target.checked })} />
              Enable Google AdSense on this post
            </label>
          </div>

          {/* New-Post Email Broadcast Card */}
          {form.type === 'post' && (
            <div className="rounded-2xl border border-emerald-500/30 bg-white dark:bg-slate-900 p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-bold text-sm uppercase tracking-wider text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
                  <Bell className="w-4 h-4" /> Subscriber Alert
                </h3>
                <span className="text-[11px] font-semibold text-slate-500">
                  {activeSubs} active sub{activeSubs === 1 ? '' : 's'}
                </span>
              </div>

              <div className="text-[11px] flex items-center justify-between gap-2">
                <span className={`inline-flex items-center gap-1 font-semibold ${providerReady ? 'text-emerald-500' : 'text-amber-500'}`}>
                  {providerReady ? <CheckCircle2 className="w-3.5 h-3.5" /> : <XCircle className="w-3.5 h-3.5" />}
                  {providerReady ? `${activeProvider.toUpperCase()} ready` : `${activeProvider.toUpperCase()} key missing`}
                </span>
                <Link to="/admin/mailing-list" className="text-blue-500 font-semibold hover:underline">
                  Mailing Studio &rarr;
                </Link>
              </div>

              <label className="flex items-center gap-2 text-sm font-medium pt-1">
                <input
                  type="checkbox"
                  checked={notifyOnPublish}
                  onChange={(e) => {
                    setNotifyOnPublish(e.target.checked);
                    if (e.target.checked && form.status === 'draft') {
                      setForm((prev) => ({ ...prev, status: 'published' }));
                    }
                  }}
                />
                Email subscribers when I click Save
              </label>

              <div>
                <label className="block text-xs font-semibold mb-1">Custom Email Subject (optional)</label>
                <input
                  placeholder={form.title ? `New Article: ${form.title}` : 'New Article: ...'}
                  value={notifySubject}
                  onChange={(e) => setNotifySubject(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-1.5 text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Target Segment Tag (optional)</label>
                <input
                  placeholder="Blank = ALL active subscribers"
                  value={notifySegment}
                  onChange={(e) => setNotifySegment(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-1.5 text-xs"
                />
              </div>

              {!isNew && form.status === 'published' && (
                <button
                  type="button"
                  disabled={broadcasting}
                  onClick={handleSendAlertNow}
                  className="w-full px-3.5 py-2 rounded-xl border border-emerald-500/40 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/10 text-xs font-semibold inline-flex items-center justify-center gap-1.5 disabled:opacity-50"
                >
                  {broadcasting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                  {broadcasting ? 'Sending Broadcast...' : 'Send Email Alert Now'}
                </button>
              )}
            </div>
          )}

          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-bold text-sm uppercase tracking-wider text-slate-500">SEO &amp; Social Meta</h3>
              <button
                type="button"
                onClick={handleGenerateAiSeo}
                disabled={generatingAi}
                className="text-xs font-semibold text-violet-500 hover:text-violet-400 inline-flex items-center gap-1 disabled:opacity-50"
              >
                {generatingAi ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                Auto-fill with AI
              </button>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">SEO Title ({(form.seo_title || form.title).length}/60)</label>
              <input value={form.seo_title} onChange={(e) => setForm({ ...form, seo_title: e.target.value })} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-xs" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Meta Description ({(form.seo_description || form.excerpt).length}/160)</label>
              <textarea rows={3} value={form.seo_description} onChange={(e) => setForm({ ...form, seo_description: e.target.value })} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-xs" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Canonical URL (optional)</label>
              <input value={form.canonical_url} onChange={(e) => setForm({ ...form, canonical_url: e.target.value })} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-xs" />
            </div>
          </div>
        </div>
      </div>

      <MediaPickerModal
        open={Boolean(pickerTarget)}
        onClose={() => setPickerTarget(null)}
        onSelect={(url) => setForm((f) => ({ ...f, [pickerTarget]: url }))}
      />
    </form>
  );
}
