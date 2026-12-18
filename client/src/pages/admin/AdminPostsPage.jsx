import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Edit, Plus, Share2, Trash2, X } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import ShareBar from '../../components/share/ShareBar';

export default function AdminPostsPage() {
  const [posts, setPosts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [filterType, setFilterType] = useState('all');
  const [filterCategory, setFilterCategory] = useState('');
  const [sharePost, setSharePost] = useState(null);

  useEffect(() => {
    apiFetch('/api/admin/categories')
      .then((res) => setCategories(res.categories || []))
      .catch(() => {});
  }, []);

  async function load() {
    const qs = new URLSearchParams();
    if (filterType !== 'all') qs.set('type', filterType);
    if (filterCategory) qs.set('category', filterCategory);
    const query = qs.toString() ? `?${qs.toString()}` : '';
    const res = await apiFetch(`/api/admin/posts${query}`);
    setPosts(res.posts || []);
  }

  useEffect(() => {
    load();
  }, [filterType, filterCategory]);

  async function handleDelete(id) {
    if (!window.confirm('Delete this item permanently?')) return;
    await apiFetch(`/api/admin/posts/${id}`, { method: 'DELETE' });
    load();
  }

  async function openShare(p) {
    const full = await apiFetch(`/api/admin/posts/${p.id}`);
    setSharePost(full.post);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-bold">Posts &amp; Pages</h1>
          <div className="flex rounded-lg border border-slate-300 dark:border-slate-700 overflow-hidden text-xs">
            {['all', 'post', 'page'].map((t) => (
              <button
                key={t}
                onClick={() => setFilterType(t)}
                className={`px-3 py-1.5 capitalize font-semibold ${filterType === t ? 'bg-blue-600 text-white' : ''}`}
              >
                {t}
              </button>
            ))}
          </div>

          <select
            aria-label="Filter by category"
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value)}
            className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold"
          >
            <option value="">All Categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.name}>{c.name}</option>
            ))}
          </select>
        </div>

        <Link to="/admin/posts/new" className="px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-semibold inline-flex items-center gap-2">
          <Plus className="w-4 h-4" /> Create New
        </Link>
      </div>

      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="text-xs uppercase text-slate-500 border-b border-slate-200 dark:border-slate-800">
            <tr>
              <th className="p-4">Title</th>
              <th className="p-4">Type</th>
              <th className="p-4">Category</th>
              <th className="p-4">Status</th>
              <th className="p-4">Views</th>
              <th className="p-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
            {posts.map((p) => (
              <tr key={p.id}>
                <td className="p-4">
                  <div className="font-semibold">{p.title}</div>
                  <div className="text-xs text-slate-500">/{p.type === 'page' ? 'p' : 'blog'}/{p.slug}</div>
                </td>
                <td className="p-4 capitalize text-xs">{p.type}</td>
                <td className="p-4 text-xs">{p.category}</td>
                <td className="p-4">
                  <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${p.status === 'published' ? 'bg-emerald-500/15 text-emerald-500' : 'bg-amber-500/15 text-amber-500'}`}>
                    {p.status}
                  </span>
                </td>
                <td className="p-4 text-xs">{p.views_count}</td>
                <td className="p-4 text-right space-x-2 whitespace-nowrap">
                  {p.status === 'published' && (
                    <button onClick={() => openShare(p)} title="1-Click Social Share" className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-blue-500">
                      <Share2 className="w-4 h-4" />
                    </button>
                  )}
                  <Link to={`/admin/posts/${p.id}`} className="inline-block p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800">
                    <Edit className="w-4 h-4" />
                  </Link>
                  <button onClick={() => handleDelete(p.id)} className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-rose-500">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {sharePost && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="w-full max-w-xl rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold">Share: {sharePost.title}</h3>
              <button onClick={() => setSharePost(null)}><X className="w-4 h-4" /></button>
            </div>
            <ShareBar post={sharePost} />
          </div>
        </div>
      )}
    </div>
  );
}
