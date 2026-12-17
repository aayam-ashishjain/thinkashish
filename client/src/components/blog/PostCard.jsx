import React from 'react';
import { Link } from 'react-router-dom';
import { Clock, Eye, Heart } from 'lucide-react';

export default function PostCard({ post }) {
  const dateStr = post.published_at
    ? new Date(post.published_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
    : '';

  return (
    <article className="group flex flex-col rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 overflow-hidden hover:border-slate-400 dark:hover:border-slate-600 transition shadow-sm">
      {post.cover_image ? (
        <Link to={`/blog/${post.slug}`} className="aspect-[16/9] overflow-hidden bg-slate-100 dark:bg-slate-800">
          <img
            src={post.cover_image}
            alt={post.title}
            loading="lazy"
            className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
          />
        </Link>
      ) : (
        <Link
          to={`/blog/${post.slug}`}
          className="aspect-[16/9] bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-6 flex flex-col justify-between"
        >
          <span className="text-[11px] uppercase tracking-widest font-semibold text-blue-400">
            {post.category}
          </span>
          <div className="text-white/90 font-serif text-xl font-bold line-clamp-2">{post.title}</div>
        </Link>
      )}

      <div className="p-5 flex-1 flex flex-col">
        <div className="flex items-center justify-between text-xs text-slate-500 mb-2">
          <span className="font-semibold" style={{ color: 'var(--accent-color)' }}>
            {post.category}
          </span>
          <span>{dateStr}</span>
        </div>

        <Link to={`/blog/${post.slug}`}>
          <h3 className="text-xl font-bold text-slate-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 transition leading-snug">
            {post.title}
          </h3>
        </Link>

        <p className="mt-2.5 text-sm text-slate-600 dark:text-slate-400 line-clamp-3 flex-1">
          {post.excerpt}
        </p>

        <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center gap-4 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1">
            <Clock className="w-3.5 h-3.5" /> {post.reading_time_mins || 1} min
          </span>
          <span className="inline-flex items-center gap-1">
            <Eye className="w-3.5 h-3.5" /> {post.views_count || 0}
          </span>
          <span className="inline-flex items-center gap-1">
            <Heart className="w-3.5 h-3.5" /> {post.likes_count || 0}
          </span>
        </div>
      </div>
    </article>
  );
}
