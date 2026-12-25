import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { useSite } from '../context/SiteContext';
import { setPageMeta } from '../lib/seo';
import PostCard from '../components/blog/PostCard';
import AdSlot from '../components/ads/AdSlot';

export default function BlogPage() {
  const { site } = useSite();
  const [params, setParams] = useSearchParams();
  const [posts, setPosts] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [searchInput, setSearchInput] = useState(params.get('q') || '');

  const category = params.get('category') || '';
  const tag = params.get('tag') || '';
  const q = params.get('q') || '';
  const page = parseInt(params.get('page') || '1', 10);

  useEffect(() => {
    setPageMeta({
      title: `Blog Center | ${site?.general?.siteName || 'Ashish Jain'}`,
      description: 'Articles, engineering breakdowns, and thought leadership.',
    });
  }, [site]);

  useEffect(() => {
    setLoading(true);
    const qs = new URLSearchParams({ page: String(page), limit: '9' });
    if (category) qs.set('category', category);
    if (tag) qs.set('tag', tag);
    if (q) qs.set('q', q);

    apiFetch(`/api/public/posts?${qs.toString()}`)
      .then((res) => {
        setPosts(res.posts || []);
        setPagination(res.pagination || { page: 1, totalPages: 1, total: 0 });
      })
      .finally(() => setLoading(false));
  }, [category, tag, q, page]);

  function updateFilter(patch) {
    const next = new URLSearchParams(params);
    Object.entries(patch).forEach(([k, v]) => {
      if (v) next.set(k, v);
      else next.delete(k);
    });
    next.set('page', '1');
    setParams(next);
  }

  const managedCategories = site?.categories || [];

  return (
    <div className="fluid-shell py-6 sm:py-10">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8">
        <div>
          <h1 className="fluid-page-title font-bold tracking-tight">Blog Center</h1>
          <p className="mt-2 text-slate-600 dark:text-slate-400">
            {pagination.total} published article{pagination.total === 1 ? '' : 's'}
            {category ? ` in ${category}` : ''}
            {tag ? ` tagged #${tag}` : ''}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 w-full lg:w-auto">
          <select
            aria-label="Filter by category"
            value={category}
            onChange={(e) => updateFilter({ category: e.target.value, tag: '' })}
            className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-sm font-medium min-w-[200px]"
          >
            <option value="">All Categories</option>
            {managedCategories.map((c) => {
              const name = c.name || c.category;
              return (
                <option key={c.id || name} value={name}>
                  {name} ({c.count ?? 0})
                </option>
              );
            })}
          </select>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              updateFilter({ q: searchInput.trim() });
            }}
            className="flex gap-2 flex-1 sm:w-72"
          >
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search articles..."
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
              />
            </div>
            <button
              className="px-4 py-2 rounded-xl text-sm font-semibold text-white"
              style={{ backgroundColor: 'var(--accent-color)' }}
            >
              Go
            </button>
          </form>
        </div>
      </div>

      {tag && (
        <div className="mb-6 flex items-center gap-2 text-xs">
          <span className="px-3 py-1 rounded-full bg-blue-600/15 text-blue-500 font-semibold">
            Tag: #{tag}
          </span>
          <button
            onClick={() => updateFilter({ tag: '' })}
            className="text-slate-500 hover:underline"
          >
            Clear tag
          </button>
        </div>
      )}

      <AdSlot slotKey="header" />

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-80 rounded-2xl bg-slate-200 dark:bg-slate-800 animate-pulse" />
          ))}
        </div>
      ) : posts.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 p-12 text-center text-slate-500">
          No articles matched your filter.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
          {posts.map((p) => (
            <PostCard key={p.id} post={p} />
          ))}
        </div>
      )}

      {pagination.totalPages > 1 && (
        <div className="mt-10 flex justify-center gap-2">
          {Array.from({ length: pagination.totalPages }, (_, i) => i + 1).map((pNum) => (
            <button
              key={pNum}
              onClick={() => {
                const next = new URLSearchParams(params);
                next.set('page', String(pNum));
                setParams(next);
              }}
              className={`w-9 h-9 rounded-lg text-sm font-semibold ${
                pNum === pagination.page
                  ? 'text-white'
                  : 'border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300'
              }`}
              style={pNum === pagination.page ? { backgroundColor: 'var(--accent-color)' } : undefined}
            >
              {pNum}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
