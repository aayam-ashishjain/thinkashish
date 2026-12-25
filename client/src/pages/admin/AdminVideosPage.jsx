import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, RefreshCw, Star, Trash2 } from 'lucide-react';
import { apiFetch } from '../../lib/api';

export default function AdminVideosPage() {
  const [videos, setVideos] = useState([]);
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState({ youtube_url: '', title: '', description: '', category: 'General', is_featured: false });
  const [channelId, setChannelId] = useState('');
  const [msg, setMsg] = useState('');
  const [syncing, setSyncing] = useState(false);

  async function load() {
    const [vRes, cRes] = await Promise.all([
      apiFetch('/api/admin/videos'),
      apiFetch('/api/admin/categories').catch(() => ({ categories: [] })),
    ]);
    setVideos(vRes.videos || []);
    const cats = cRes.categories || [];
    setCategories(cats);
    if (cats.length > 0) {
      setForm((prev) => ({
        ...prev,
        category: cats.some((c) => c.name === prev.category) ? prev.category : cats[0].name,
      }));
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function addVideo(e) {
    e.preventDefault();
    setMsg('');
    await apiFetch('/api/admin/videos', { method: 'POST', body: JSON.stringify(form) });
    setForm((prev) => ({ youtube_url: '', title: '', description: '', category: prev.category, is_featured: false }));
    setMsg('Video added.');
    load();
  }

  async function updateVideo(id, patch) {
    await apiFetch(`/api/admin/videos/${id}`, { method: 'PATCH', body: JSON.stringify(patch) });
    load();
  }

  async function syncRss() {
    setSyncing(true);
    setMsg('');
    try {
      const res = await apiFetch('/api/admin/videos/sync-rss', { method: 'POST', body: JSON.stringify({ channelId }) });
      setMsg(`Synced ${res.synced} videos from YouTube Channel RSS. Assign categories or star featured videos below.`);
      load();
    } catch (err) {
      setMsg(err.message);
    } finally {
      setSyncing(false);
    }
  }

  const categoryOptions = categories.length > 0 ? categories.map((c) => c.name) : ['General'];

  return (
    <div className="space-y-6 max-w-5xl">
      <div>
        <h1 className="text-2xl font-bold">YouTube Hub Manager</h1>
        <p className="text-sm text-slate-500">Embed videos, auto-sync via YouTube RSS, assign categories, and star featured videos for homepage YouTube Hub blocks.</p>
      </div>
      {msg && <div className="p-3 rounded-xl bg-blue-500/15 text-blue-500 text-sm">{msg}</div>}

      <div className="grid lg:grid-cols-2 gap-6">
        <form onSubmit={addVideo} className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
          <h2 className="font-bold text-sm">Add Single Video</h2>
          <input required placeholder="YouTube URL or Video ID" value={form.youtube_url} onChange={(e) => setForm({ ...form, youtube_url: e.target.value })} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm" />
          <input required placeholder="Video Title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm" />
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-semibold text-slate-500">Category</label>
              <Link to="/admin/categories" className="text-[11px] font-semibold text-blue-500 hover:underline">+ Manage</Link>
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
          <label className="flex items-center gap-2 text-xs font-medium">
            <input type="checkbox" checked={form.is_featured} onChange={(e) => setForm({ ...form, is_featured: e.target.checked })} />
            Pin as Featured Video
          </label>
          <button className="px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-semibold inline-flex items-center gap-1.5">
            <Plus className="w-4 h-4" /> Embed Video
          </button>
        </form>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
          <h2 className="font-bold text-sm">Auto-Sync Channel via RSS (Zero API Key)</h2>
          <p className="text-xs text-slate-500">Enter your YouTube Channel ID (starts with UC...) to pull your latest 15 videos automatically.</p>
          <input placeholder="UCxxxxxxxxxxxxxxxxxxxxxx" value={channelId} onChange={(e) => setChannelId(e.target.value)} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm font-mono" />
          <button onClick={syncRss} disabled={syncing} className="px-4 py-2 rounded-xl bg-red-600 text-white text-sm font-semibold inline-flex items-center gap-1.5">
            <RefreshCw className={`w-4 h-4 ${syncing ? 'animate-spin' : ''}`} /> {syncing ? 'Syncing...' : 'Sync YouTube RSS'}
          </button>
        </div>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {videos.map((v) => {
          const videoCats = Array.from(new Set([...categoryOptions, v.category].filter(Boolean)));
          return (
            <div key={v.id} className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden flex flex-col">
              <img src={v.thumbnail_url} alt={v.title} className="w-full aspect-video object-cover" />
              <div className="p-3.5 space-y-2.5 flex-1 flex flex-col justify-between">
                <div className="flex items-start justify-between gap-2">
                  <div className="text-sm font-semibold line-clamp-2">{v.title}</div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => updateVideo(v.id, { is_featured: !v.is_featured })}
                      title={v.is_featured ? 'Unpin Featured' : 'Pin as Featured Video'}
                      className={`p-1 rounded ${v.is_featured ? 'text-amber-500' : 'text-slate-400 hover:text-amber-500'}`}
                    >
                      <Star className={`w-4 h-4 ${v.is_featured ? 'fill-current' : ''}`} />
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await apiFetch(`/api/admin/videos/${v.id}`, { method: 'DELETE' });
                        load();
                      }}
                      className="text-rose-500 p-1"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <select
                    aria-label="Video category"
                    value={v.category || 'General'}
                    onChange={(e) => updateVideo(v.id, { category: e.target.value })}
                    className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 py-1 text-xs"
                  >
                    {videoCats.map((cat) => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                  <span className="text-[11px] text-slate-400 uppercase font-mono">{v.source}</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
