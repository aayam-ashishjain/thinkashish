import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Play, X } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { useSite } from '../context/SiteContext';
import { setPageMeta } from '../lib/seo';

export default function VideosPage() {
  const { site } = useSite();
  const [params, setParams] = useSearchParams();
  const [videos, setVideos] = useState([]);
  const [loading, setLoading] = useState(true);

  const watchId = params.get('watch');
  const activeCategory = params.get('category') || '';

  useEffect(() => {
    setPageMeta({ title: 'YouTube Hub', description: 'Embedded YouTube explainers, tech walkthroughs, and talks.' });
    apiFetch('/api/public/videos?limit=50')
      .then((res) => setVideos(res.videos || []))
      .finally(() => setLoading(false));
  }, []);

  const managedNames = (site?.categories || []).map((c) => c.name || c.category).filter(Boolean);
  const videoNames = videos.map((v) => v.category).filter(Boolean);
  const categories = Array.from(new Set([...managedNames, ...videoNames])).sort();

  const filtered = activeCategory ? videos.filter((v) => v.category === activeCategory) : videos;
  const activeVideo = videos.find((v) => v.youtube_id === watchId);

  function setCategoryFilter(nextCat) {
    const next = new URLSearchParams(params);
    if (nextCat) next.set('category', nextCat);
    else next.delete('category');
    setParams(next);
  }

  function openWatch(ytId) {
    const next = new URLSearchParams(params);
    if (ytId) next.set('watch', ytId);
    else next.delete('watch');
    setParams(next);
  }

  return (
    <div className="fluid-container py-6 sm:py-10">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="fluid-page-title font-bold">YouTube Hub</h1>
          <p className="mt-2 text-slate-600 dark:text-slate-400">
            Watch embedded explainers directly here without leaving the site
            {activeCategory ? ` · Category: ${activeCategory}` : ''}.
          </p>
        </div>

        <select
          aria-label="Filter videos by category"
          value={activeCategory}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-sm font-medium min-w-[200px]"
        >
          <option value="">All Categories</option>
          {categories.map((cat) => (
            <option key={cat} value={cat}>{cat}</option>
          ))}
        </select>
      </div>

      {watchId && (
        <div className="mt-8 rounded-3xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-black shadow-2xl">
          <div className="flex items-center justify-between px-4 py-3 bg-slate-900 text-white">
            <span className="text-sm font-semibold truncate">{activeVideo?.title || 'Now Playing'}</span>
            <button onClick={() => openWatch('')} className="p-1 rounded-lg hover:bg-slate-800">
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="aspect-video">
            <iframe
              className="w-full h-full"
              src={`https://www.youtube-nocookie.com/embed/${watchId}?autoplay=1`}
              title={activeVideo?.title || 'YouTube Video'}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          </div>
        </div>
      )}

      {loading ? (
        <div className="mt-8 text-slate-500">Loading videos...</div>
      ) : filtered.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-12 text-center text-slate-500">
          No videos matched this category yet. Add videos or sync your channel RSS inside <strong>Admin -&gt; YouTube Hub</strong>.
        </div>
      ) : (
        <div className="mt-8 grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((vid) => (
            <button
              key={vid.id}
              onClick={() => {
                openWatch(vid.youtube_id);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="text-left group rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden hover:border-slate-400 dark:hover:border-slate-600 transition"
            >
              <div className="relative aspect-video bg-slate-900">
                <img src={vid.thumbnail_url} alt={vid.title} loading="lazy" className="w-full h-full object-cover group-hover:scale-105 transition duration-300" />
                <span className="absolute inset-0 flex items-center justify-center bg-black/30 group-hover:bg-black/15">
                  <span className="w-12 h-12 rounded-full bg-red-600 text-white flex items-center justify-center shadow-lg">
                    <Play className="w-5 h-5 fill-current ml-0.5" />
                  </span>
                </span>
              </div>
              <div className="p-4">
                <div className="text-xs text-slate-500 mb-1">{vid.category}</div>
                <h3 className="font-bold text-base line-clamp-2">{vid.title}</h3>
                {vid.description && <p className="mt-1.5 text-xs text-slate-500 line-clamp-2">{vid.description}</p>}
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
