import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Image as ImageIcon, Save } from 'lucide-react';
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
  category: 'AI & Architecture',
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
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [pickerTarget, setPickerTarget] = useState(null);

  useEffect(() => {
    if (isNew) {
      setForm(EMPTY_POST);
      return;
    }
    apiFetch(`/api/admin/posts/${id}`)
      .then((res) => {
        const p = res.post;
        setForm({ ...p, tags: Array.isArray(p.tags) ? p.tags.join(', ') : '' });
      })
      .catch((e) => setErr(e.message));
  }, [id, isNew]);

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    setMsg('');
    setErr('');
    try {
      const payload = {
        ...form,
        tags: form.tags.split(',').map((t) => t.trim()).filter(Boolean),
      };
      const res = isNew
        ? await apiFetch('/api/admin/posts', { method: 'POST', body: JSON.stringify(payload) })
        : await apiFetch(`/api/admin/posts/${id}`, { method: 'PUT', body: JSON.stringify(payload) });

      setMsg('Saved successfully.');
      if (isNew) {
        navigate(`/admin/posts/${res.post.id}`, { replace: true });
      }
    } catch (e2) {
      setErr(e2.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-bold">{isNew ? 'Create Post / Page' : 'Edit Content'}</h1>
        <div className="flex items-center gap-3">
          <select
            value={form.status}
            onChange={(e) => setForm({ ...form, status: e.target.value })}
            className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm font-semibold"
          >
            <option value="draft">Draft</option>
            <option value="published">Published</option>
          </select>
          <button
            disabled={saving}
            className="px-5 py-2 rounded-xl bg-blue-600 text-white text-sm font-semibold inline-flex items-center gap-2 hover:bg-blue-700"
          >
            <Save className="w-4 h-4" /> {saving ? 'Saving...' : 'Save'}
          </button>
        </div>
      </div>

      {msg && <div className="p-3 rounded-xl bg-emerald-500/15 text-emerald-500 text-sm">{msg}</div>}
      {err && <div className="p-3 rounded-xl bg-rose-500/15 text-rose-500 text-sm">{err}</div>}

      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 space-y-5">
          <input
            required
            placeholder="Headline..."
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-3 text-xl font-bold"
          />

          <textarea
            rows={2}
            placeholder="Short excerpt (used in cards, RSS, and social shares)"
            value={form.excerpt}
            onChange={(e) => setForm({ ...form, excerpt: e.target.value })}
            className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2.5 text-sm"
          />

          <RichEditor value={form.content_html} onChange={(html) => setForm((f) => ({ ...f, content_html: html }))} />

          {!isNew && form.status === 'published' && (
            <ShareBar post={{ ...form, tags: form.tags.split(',').map((t) => t.trim()).filter(Boolean) }} />
          )}
        </div>

        <div className="lg:col-span-4 space-y-5">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
            <h3 className="font-bold text-sm uppercase tracking-wider text-slate-500">Publishing</h3>
            <div>
              <label className="block text-xs font-semibold mb-1">Content Type</label>
              <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm">
                <option value="post">Blog Article (/blog/:slug)</option>
                <option value="page">Custom Page (/p/:slug)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">URL Slug</label>
              <input placeholder="auto-generated-from-title" value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm font-mono" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Category</label>
              <input value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Tags (comma separated)</label>
              <input value={form.tags} onChange={(e) => setForm({ ...form, tags: e.target.value })} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Cover Image</label>
              <div className="flex gap-2">
                <input value={form.cover_image} onChange={(e) => setForm({ ...form, cover_image: e.target.value })} placeholder="https://..." className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-xs" />
                <button type="button" onClick={() => setPickerTarget('cover_image')} className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700">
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

          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
            <h3 className="font-bold text-sm uppercase tracking-wider text-slate-500">SEO &amp; Social Meta</h3>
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
