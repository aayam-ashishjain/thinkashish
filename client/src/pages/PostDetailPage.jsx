import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Clock, Eye, Heart } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { useSite } from '../context/SiteContext';
import { setPageMeta } from '../lib/seo';
import ShareBar from '../components/share/ShareBar';
import AdSlot from '../components/ads/AdSlot';
import CommentSection from '../components/blog/CommentSection';
import PostCard from '../components/blog/PostCard';
import NewsletterBox from '../components/newsletter/NewsletterBox';

export default function PostDetailPage() {
  const { slug } = useParams();
  const { site } = useSite();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [liked, setLiked] = useState(false);
  const [likesCount, setLikesCount] = useState(0);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    setData(null);
    setError('');
    apiFetch(`/api/public/posts/${slug}`)
      .then((res) => {
        setData(res);
        setLikesCount(res.post.likes_count || 0);
        setPageMeta({
          title: `${res.post.seo_title || res.post.title} | ${site?.general?.siteName || ''}`,
          description: res.post.seo_description || res.post.excerpt,
        });
        apiFetch(`/api/public/posts/${res.post.id}/view`, { method: 'POST' }).catch(() => {});
      })
      .catch((err) => setError(err.message));
  }, [slug, site?.general?.siteName]);

  useEffect(() => {
    const onScroll = () => {
      const h = document.documentElement;
      const scrolled = h.scrollTop / Math.max(1, h.scrollHeight - h.clientHeight);
      setProgress(Math.min(100, Math.round(scrolled * 100)));
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  async function handleLike() {
    if (liked || !data?.post) return;
    setLiked(true);
    setLikesCount((c) => c + 1);
    try {
      const res = await apiFetch(`/api/public/posts/${data.post.id}/like`, { method: 'POST' });
      setLikesCount(res.likes_count);
    } catch {}
  }

  if (error) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center">
        <h1 className="text-2xl font-bold">Article Not Found</h1>
        <p className="mt-2 text-slate-500">{error}</p>
        <Link to="/blog" className="inline-block mt-6 text-blue-500 font-semibold">Back to Blog</Link>
      </div>
    );
  }

  if (!data) {
    return <div className="max-w-3xl mx-auto px-4 py-20 text-slate-500">Loading article...</div>;
  }

  const { post, comments, related } = data;

  return (
    <>
      {site?.theme?.showReadingProgress !== false && (
        <div className="fixed top-16 left-0 right-0 h-1 z-30 bg-transparent">
          <div className="h-full transition-all duration-100" style={{ width: `${progress}%`, backgroundColor: 'var(--accent-color)' }} />
        </div>
      )}

      <div className="fluid-container py-6 sm:py-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10">
        <article className="lg:col-span-8 min-w-0">
          <Link to="/blog" className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-900 dark:hover:text-white mb-6">
            <ArrowLeft className="w-4 h-4" /> All Articles
          </Link>

          <div className="flex items-center gap-3 text-xs font-semibold uppercase tracking-wider mb-3">
            <Link to={`/blog?category=${encodeURIComponent(post.category)}`} style={{ color: 'var(--accent-color)' }}>
              {post.category}
            </Link>
            <span className="text-slate-400">·</span>
            <span className="text-slate-500">
              {post.published_at ? new Date(post.published_at).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }) : ''}
            </span>
          </div>

          <h1 className="fluid-hero-title font-bold">{post.title}</h1>
          {post.excerpt && <p className="mt-4 text-lg text-slate-600 dark:text-slate-400 leading-relaxed">{post.excerpt}</p>}

          <div className="mt-6 flex flex-wrap items-center justify-between gap-4 py-4 border-y border-slate-200 dark:border-slate-800 text-xs text-slate-500">
            <div className="flex items-center gap-4">
              <span className="inline-flex items-center gap-1"><Clock className="w-3.5 h-3.5" /> {post.reading_time_mins} min read</span>
              <span className="inline-flex items-center gap-1"><Eye className="w-3.5 h-3.5" /> {post.views_count + 1} views</span>
            </div>
            <button
              onClick={handleLike}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-semibold transition ${
                liked
                  ? 'border-rose-500 bg-rose-500/10 text-rose-500'
                  : 'border-slate-300 dark:border-slate-700 hover:border-rose-400'
              }`}
            >
              <Heart className={`w-3.5 h-3.5 ${liked ? 'fill-current' : ''}`} /> {likesCount}
            </button>
          </div>

          {post.cover_image && (
            <img src={post.cover_image} alt={post.title} className="mt-8 w-full rounded-2xl object-cover max-h-[460px]" />
          )}

          <AdSlot slotKey="midArticle" enabledOnPost={post.show_ads} />

          <div
            className="mt-8 prose prose-base sm:prose-lg dark:prose-invert max-w-none prose-headings:tracking-tight prose-a:text-blue-500"
            dangerouslySetInnerHTML={{ __html: post.content_html }}
          />

          {post.tags?.length > 0 && (
            <div className="mt-8 flex flex-wrap gap-2">
              {post.tags.map((t) => (
                <Link
                  key={t}
                  to={`/blog?tag=${encodeURIComponent(t)}`}
                  className="px-3 py-1 rounded-full text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300"
                >
                  #{t}
                </Link>
              ))}
            </div>
          )}

          <div className="mt-10">
            <ShareBar post={post} />
          </div>

          <div className="mt-10"><NewsletterBox source={`post:${post.slug}`} title="Enjoyed this article? Join the mailing list" subtitle="Get future essays and breakdowns delivered straight to your inbox." /></div>

          <CommentSection postId={post.id} initialComments={comments} />
        </article>

        <aside className="lg:col-span-4 min-w-0 space-y-6">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-6">
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">Written By</div>
            <div className="font-bold text-lg">{site?.general?.ownerName || 'Ashish Jain'}</div>
            <div className="text-xs text-slate-500 mb-3">{site?.general?.ownerRole}</div>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{site?.general?.ownerBio}</p>
            <div className="mt-4 flex gap-2">
              <Link to="/resume" className="text-xs font-semibold px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700">
                Resume
              </Link>
              <Link to="/contact" className="text-xs font-semibold px-3 py-1.5 rounded-lg text-white" style={{ backgroundColor: 'var(--accent-color)' }}>
                Work With Me
              </Link>
            </div>
          </div>

          <AdSlot slotKey="sidebar" enabledOnPost={post.show_ads} />

          {related?.length > 0 && (
            <div className="space-y-4">
              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500">Read Next</h3>
              {related.map((r) => (
                <PostCard key={r.id} post={r} />
              ))}
            </div>
          )}
        </aside>
      </div>
    </>
  );
}
