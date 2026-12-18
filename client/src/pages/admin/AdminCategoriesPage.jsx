import React, { useEffect, useState } from 'react';
import { Check, Edit2, Plus, Trash2, X } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { useSite } from '../../context/SiteContext';

export default function AdminCategoriesPage() {
  const { refreshSite } = useSite();
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState({ name: '', description: '' });
  const [editingId, setEditingId] = useState(null);
  const [editDraft, setEditDraft] = useState({ name: '', description: '' });
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  async function load() {
    try {
      const res = await apiFetch('/api/admin/categories');
      setCategories(res.categories || []);
    } catch (e) {
      setErr(e.message);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function handleCreate(e) {
    e.preventDefault();
    setMsg('');
    setErr('');
    try {
      await apiFetch('/api/admin/categories', {
        method: 'POST',
        body: JSON.stringify(form),
      });
      setForm({ name: '', description: '' });
      setMsg('Category created.');
      await load();
      await refreshSite();
    } catch (e2) {
      setErr(e2.message);
    }
  }

  async function handleUpdate(id) {
    setMsg('');
    setErr('');
    try {
      await apiFetch(`/api/admin/categories/${id}`, {
        method: 'PUT',
        body: JSON.stringify(editDraft),
      });
      setEditingId(null);
      setMsg('Category updated (existing posts & videos automatically synced).');
      await load();
      await refreshSite();
    } catch (e2) {
      setErr(e2.message);
    }
  }

  async function handleDelete(cat) {
    if (!window.confirm(`Delete "${cat.name}"? Any posts or videos in it will be reassigned to "General".`)) {
      return;
    }
    setMsg('');
    setErr('');
    try {
      await apiFetch(`/api/admin/categories/${cat.id}`, { method: 'DELETE' });
      setMsg(`Deleted "${cat.name}".`);
      await load();
      await refreshSite();
    } catch (e2) {
      setErr(e2.message);
    }
  }

  return (
    <div className="space-y-6 max-w-5xl">
      <div>
        <h1 className="text-2xl font-bold">Manage Categories</h1>
        <p className="text-sm text-slate-500">
          Categories appear as dropdown lists across the Post Editor, Blog Center, and YouTube Hub. Renaming a category updates all linked posts automatically.
        </p>
      </div>

      {msg && <div className="p-3 rounded-xl bg-emerald-500/15 text-emerald-500 text-sm">{msg}</div>}
      {err && <div className="p-3 rounded-xl bg-rose-500/15 text-rose-500 text-sm">{err}</div>}

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={handleCreate}
          className="lg:col-span-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4"
        >
          <h2 className="font-bold text-sm uppercase tracking-wider text-slate-500">Add New Category</h2>
          <div>
            <label className="block text-xs font-semibold mb-1">Category Name *</label>
            <input
              required
              placeholder="e.g. Cloud FinOps"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Description (optional)</label>
            <textarea
              rows={3}
              placeholder="Short summary of topics covered..."
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm"
            />
          </div>
          <button className="w-full px-4 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 hover:bg-blue-700">
            <Plus className="w-4 h-4" /> Add Category
          </button>
        </form>

        <div className="lg:col-span-8 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs uppercase text-slate-500 border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="p-4">Name &amp; Description</th>
                <th className="p-4">Posts</th>
                <th className="p-4">Videos</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {categories.map((cat) => {
                const isEditing = editingId === cat.id;
                return (
                  <tr key={cat.id}>
                    <td className="p-4">
                      {isEditing ? (
                        <div className="space-y-2">
                          <input
                            value={editDraft.name}
                            onChange={(e) => setEditDraft({ ...editDraft, name: e.target.value })}
                            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-2.5 py-1.5 text-sm font-semibold"
                          />
                          <input
                            value={editDraft.description}
                            onChange={(e) => setEditDraft({ ...editDraft, description: e.target.value })}
                            placeholder="Description"
                            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-2.5 py-1 text-xs"
                          />
                        </div>
                      ) : (
                        <div>
                          <div className="font-semibold">{cat.name}</div>
                          <div className="text-xs text-slate-500 font-mono">/{cat.slug}</div>
                          {cat.description && <div className="text-xs text-slate-500 mt-0.5">{cat.description}</div>}
                        </div>
                      )}
                    </td>
                    <td className="p-4 text-xs font-semibold">{cat.post_count ?? 0}</td>
                    <td className="p-4 text-xs font-semibold">{cat.video_count ?? 0}</td>
                    <td className="p-4 text-right whitespace-nowrap space-x-1">
                      {isEditing ? (
                        <>
                          <button onClick={() => handleUpdate(cat.id)} title="Save" className="p-2 rounded-lg bg-emerald-500/15 text-emerald-500">
                            <Check className="w-4 h-4" />
                          </button>
                          <button onClick={() => setEditingId(null)} title="Cancel" className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800">
                            <X className="w-4 h-4" />
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            onClick={() => {
                              setEditingId(cat.id);
                              setEditDraft({ name: cat.name, description: cat.description || '' });
                            }}
                            title="Rename / Edit"
                            className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          {cat.name.toLowerCase() !== 'general' && (
                            <button
                              onClick={() => handleDelete(cat)}
                              title="Delete"
                              className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-rose-500"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
