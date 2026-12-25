import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Play } from 'lucide-react';
import { useSite } from '../context/SiteContext';
import { apiFetch } from '../lib/api';
import { setPageMeta } from '../lib/seo';
import PostCard from '../components/blog/PostCard';
import AdSlot from '../components/ads/AdSlot';
import HeroCarousel from '../components/home/HeroCarousel';
import NewsletterBox from '../components/newsletter/NewsletterBox';

const isHeroSection = (sec) => sec?.type === 'hero' || sec?.type === 'hero_html';

export default function HomePage() {
  const { site, ready } = useSite();
  const [postsBySection, setPostsBySection] = useState({});
  const [loadingPosts, setLoadingPosts] = useState(true);
  const [videosBySection, setVideosBySection] = useState({});
  const [loadingVideos, setLoadingVideos] = useState(true);
  const [resume, setResume] = useState(null);

  useEffect(() => {
    setPageMeta({
      title: site?.general?.seo?.defaultTitle || site?.general?.siteName || 'Home',
      description: site?.general?.seo?.defaultDescription || site?.general?.punchline || site?.general?.tagline || '',
    });
  }, [site]);

  useEffect(() => {
    apiFetch('/api/public/resume')
      .then((rRes) => setResume(rRes.resume || null))
      .catch(() => setResume(null));
  }, []);

  const sections = useMemo(
    () => (site?.homepage?.sections || []).filter((s) => s.visible !== false),
    [site?.homepage?.sections]
  );

  // Per-block specs for every visible featured_posts section
  const featuredBlocksKey = useMemo(() => {
    const specs = sections
      .filter((s) => s.type === 'featured_posts')
      .map((s) => ({
        id: s.id,
        count: Math.min(24, Math.max(1, Number(s.data?.count) || 6)),
        categories: Array.isArray(s.data?.categories) ? s.data.categories.filter(Boolean) : [],
        featuredOnly: Boolean(s.data?.featuredOnly),
      }));
    return JSON.stringify(specs);
  }, [sections]);

  // Per-block specs for every visible youtube_hub section
  const youtubeBlocksKey = useMemo(() => {
    const specs = sections
      .filter((s) => s.type === 'youtube_hub')
      .map((s) => ({
        id: s.id,
        count: Math.min(24, Math.max(1, Number(s.data?.count) || 3)),
        categories: Array.isArray(s.data?.categories) ? s.data.categories.filter(Boolean) : [],
        featuredOnly: Boolean(s.data?.featuredOnly),
      }));
    return JSON.stringify(specs);
  }, [sections]);

  useEffect(() => {
    if (!ready) return undefined;
    let cancelled = false;
    const specs = JSON.parse(featuredBlocksKey);

    if (specs.length === 0) {
      setPostsBySection({});
      setLoadingPosts(false);
      return undefined;
    }

    setLoadingPosts(true);
    Promise.all(
      specs.map(async (spec) => {
        const qs = new URLSearchParams({ limit: String(spec.count) });
        spec.categories.forEach((cat) => qs.append('category', cat));
        if (spec.featuredOnly) qs.set('featured', 'true');
        const res = await apiFetch(`/api/public/posts?${qs.toString()}`).catch(() => ({ posts: [] }));
        return [spec.id, res.posts || []];
      })
    ).then((entries) => {
      if (cancelled) return;
      setPostsBySection(Object.fromEntries(entries));
      setLoadingPosts(false);
    });

    return () => {
      cancelled = true;
    };
  }, [ready, featuredBlocksKey]);

  useEffect(() => {
    if (!ready) return undefined;
    let cancelled = false;
    const specs = JSON.parse(youtubeBlocksKey);

    if (specs.length === 0) {
      setVideosBySection({});
      setLoadingVideos(false);
      return undefined;
    }

    setLoadingVideos(true);
    Promise.all(
      specs.map(async (spec) => {
        const qs = new URLSearchParams({ limit: String(spec.count) });
        spec.categories.forEach((cat) => qs.append('category', cat));
        if (spec.featuredOnly) qs.set('featured', 'true');
        const res = await apiFetch(`/api/public/videos?${qs.toString()}`).catch(() => ({ videos: [] }));
        return [spec.id, res.videos || []];
      })
    ).then((entries) => {
      if (cancelled) return;
      setVideosBySection(Object.fromEntries(entries));
      setLoadingVideos(false);
    });

    return () => {
      cancelled = true;
    };
  }, [ready, youtubeBlocksKey]);

  const heroSlides = sections.filter(isHeroSection);
  const heroCarouselConfig = site?.homepage?.heroCarousel || {};
  let heroCarouselRendered = false;

  return (
    <div className="fluid-container py-6 sm:py-10 space-y-12 sm:space-y-16 lg:space-y-20">
      {sections.map((section) => {
        const d = section.data || {};

        if (isHeroSection(section)) {
          if (heroCarouselRendered) return null;
          heroCarouselRendered = true;
          return <HeroCarousel key="hero-carousel-group" slides={heroSlides} config={heroCarouselConfig} />;
        }

        if (section.type === 'featured_posts') {
          const selectedCats = Array.isArray(d.categories) ? d.categories.filter(Boolean) : [];
          const sectionPosts = postsBySection[section.id] || [];
          const browseUrl =
            selectedCats.length === 1
              ? `/blog?category=${encodeURIComponent(selectedCats[0])}`
              : '/blog';
          const browseLabel =
            selectedCats.length === 1 ? `More in ${selectedCats[0]}` : 'Browse all articles';

          return (
            <section key={section.id}>
              <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
                <div>
                  <h2 className="fluid-section-title font-bold">{d.title || 'Latest Articles'}</h2>
                  {d.subtitle && <p className="mt-1 text-slate-600 dark:text-slate-400">{d.subtitle}</p>}
                  {selectedCats.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {selectedCats.map((cat) => (
                        <Link
                          key={cat}
                          to={`/blog?category=${encodeURIComponent(cat)}`}
                          className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-200/70 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:text-blue-500 transition"
                        >
                          {cat}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
                <Link to={browseUrl} className="text-sm font-semibold inline-flex items-center gap-1" style={{ color: 'var(--accent-color)' }}>
                  {browseLabel} <ArrowRight className="w-4 h-4" />
                </Link>
              </div>

              {loadingPosts && sectionPosts.length === 0 ? (
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {[1, 2, 3].map((n) => (
                    <div key={n} className="h-72 rounded-2xl bg-slate-200 dark:bg-slate-800 animate-pulse" />
                  ))}
                </div>
              ) : sectionPosts.length === 0 ? (
                <p className="text-slate-500 text-sm">
                  {selectedCats.length > 0
                    ? `No published articles found in ${selectedCats.join(', ')} yet.`
                    : 'Publish your first article in Admin -> Posts & Pages.'}
                </p>
              ) : (
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {sectionPosts.map((post) => (
                    <PostCard key={post.id} post={post} />
                  ))}
                </div>
              )}
            </section>
          );
        }

        if (section.type === 'youtube_hub') {
          const selectedCats = Array.isArray(d.categories) ? d.categories.filter(Boolean) : [];
          const sectionVideos = videosBySection[section.id] || [];
          const hubUrl =
            selectedCats.length === 1
              ? `/videos?category=${encodeURIComponent(selectedCats[0])}`
              : '/videos';
          const hubLabel =
            selectedCats.length === 1 ? `More ${selectedCats[0]} videos` : 'Open YouTube Hub';

          return (
            <section key={section.id}>
              <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
                <div>
                  <h2 className="fluid-section-title font-bold">{d.title || 'Watch on YouTube'}</h2>
                  {d.subtitle && <p className="mt-1 text-slate-600 dark:text-slate-400">{d.subtitle}</p>}
                  {selectedCats.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {selectedCats.map((cat) => (
                        <Link
                          key={cat}
                          to={`/videos?category=${encodeURIComponent(cat)}`}
                          className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-red-500/10 text-red-600 dark:text-red-400 hover:bg-red-500/20 transition"
                        >
                          {cat}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
                <Link to={hubUrl} className="text-sm font-semibold inline-flex items-center gap-1" style={{ color: 'var(--accent-color)' }}>
                  {hubLabel} <ArrowRight className="w-4 h-4" />
                </Link>
              </div>

              {loadingVideos && sectionVideos.length === 0 ? (
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {[1, 2, 3].map((n) => (
                    <div key={n} className="h-60 rounded-2xl bg-slate-200 dark:bg-slate-800 animate-pulse" />
                  ))}
                </div>
              ) : sectionVideos.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-8 text-center text-sm text-slate-500">
                  {selectedCats.length > 0
                    ? `No videos found in ${selectedCats.join(', ')} yet. Assign categories inside Admin -> YouTube Hub.`
                    : 'Add YouTube videos or sync your YouTube Channel RSS in Admin -> YouTube Hub.'}
                </div>
              ) : (
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {sectionVideos.map((vid) => (
                    <Link
                      key={vid.id}
                      to={`/videos?watch=${vid.youtube_id}`}
                      className="group rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden hover:border-slate-400 dark:hover:border-slate-600 transition"
                    >
                      <div className="relative aspect-video bg-slate-900">
                        <img src={vid.thumbnail_url} alt={vid.title} loading="lazy" className="w-full h-full object-cover group-hover:scale-105 transition duration-300" />
                        <span className="absolute inset-0 flex items-center justify-center bg-black/30 group-hover:bg-black/15 transition">
                          <span className="w-12 h-12 rounded-full bg-red-600 text-white flex items-center justify-center shadow-lg">
                            <Play className="w-5 h-5 fill-current ml-0.5" />
                          </span>
                        </span>
                      </div>
                      <div className="p-4">
                        <div className="text-xs text-slate-500 mb-1">{vid.category}</div>
                        <h3 className="font-bold text-base line-clamp-2">{vid.title}</h3>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </section>
          );
        }

        if (section.type === 'resume_highlights' && resume) {
          return (
            <section
              key={section.id}
              className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-5 sm:p-8 lg:p-10"
            >
              <div className="grid lg:grid-cols-3 gap-8 items-start">
                <div className="lg:col-span-2">
                  <h2 className="fluid-section-title font-bold">{d.title || 'Executive Track Record'}</h2>
                  <p className="mt-2 text-slate-600 dark:text-slate-400">{d.subtitle || resume.headline}</p>
                  <p className="mt-4 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">{resume.summary}</p>
                  <div className="mt-6 flex flex-wrap gap-2">
                    {(resume.coreCompetencies || []).slice(0, 8).map((skill) => (
                      <span
                        key={skill}
                        className="px-3 py-1 rounded-full text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-6 space-y-4">
                  <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">Credentials &amp; Work</div>
                  {(resume.experience || []).slice(0, 2).map((exp) => (
                    <div key={exp.id} className="text-sm">
                      <div className="font-semibold text-slate-900 dark:text-white">{exp.role}</div>
                      <div className="text-xs text-slate-500">{exp.company} · {exp.period}</div>
                    </div>
                  ))}
                  <Link
                    to="/resume"
                    className="w-full mt-2 inline-flex justify-center items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-white"
                    style={{ backgroundColor: 'var(--accent-color)' }}
                  >
                    Full Resume &amp; PDF <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>
            </section>
          );
        }

        if (section.type === 'ad_slot') {
          return <AdSlot key={section.id} slotKey={d.slotKey || 'header'} />;
        }

        if (section.type === 'custom_html') {
          return (
            <section
              key={section.id}
              className="prose dark:prose-invert max-w-none"
              dangerouslySetInnerHTML={{ __html: d.html || '' }}
            />
          );
        }

        if (section.type === 'newsletter_cta') {
          return (
            <section key={section.id}>
              <NewsletterBox
                title={d.title || 'Stay in the loop'}
                subtitle={d.subtitle}
                buttonLabel={d.buttonLabel || 'Subscribe'}
                source="homepage"
              />
            </section>
          );
        }

        return null;
      })}
    </div>
  );
}
