import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowDown,
  ArrowUp,
  Code2,
  Eye,
  EyeOff,
  FileText,
  Image as ImageIcon,
  Layers,
  Plus,
  Save,
  Trash2,
  Upload,
  X,
  Youtube,
} from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { useSite } from '../../context/SiteContext';
import MediaPickerModal, { uploadToCloudinary } from '../../components/admin/MediaPickerModal';

const DEFAULT_CAROUSEL = {
  autoplay: true,
  intervalSeconds: 5,
  pauseOnHover: true,
  showArrows: true,
  showDots: true,
};

const STARTER_HERO_HTML = `<div style="background: linear-gradient(135deg, #0f172a 0%, #1e3a8a 100%); color: #ffffff; padding: 56px 40px; min-height: 360px; display: flex; flex-direction: column; justify-content: center;">
  <div style="font-size: 12px; letter-spacing: 0.14em; text-transform: uppercase; color: #93c5fd; font-weight: 700; margin-bottom: 14px;">FEATURED SPOTLIGHT</div>
  <h2 style="font-size: 42px; line-height: 1.12; font-weight: 800; margin: 0 0 16px; max-width: 720px;">Custom HTML Hero Banner</h2>
  <p style="font-size: 18px; color: #cbd5e1; max-width: 620px; margin: 0 0 28px;">Announce a new book, YouTube series, consulting offer, or keynote with full HTML control.</p>
  <div>
    <a href="/blog" style="display: inline-block; background: #2563eb; color: #ffffff; padding: 12px 24px; border-radius: 12px; font-weight: 600; text-decoration: none; font-size: 14px;">Explore Now &rarr;</a>
  </div>
</div>`;

export default function AdminFrontPageBuilder() {
  const { refreshSite } = useSite();
  const [general, setGeneral] = useState({ siteName: 'Ashish Jain', logoUrl: '', punchline: '' });
  const [homepage, setHomepage] = useState({ heroCarousel: DEFAULT_CAROUSEL, sections: [] });
  const [theme, setTheme] = useState({ defaultMode: 'dark', accentColor: '#2563eb', fontPairing: 'editorial', showReadingProgress: true });
  const [categories, setCategories] = useState([]);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [pickerState, setPickerState] = useState({ open: false, target: null });
  const [previewHeroId, setPreviewHeroId] = useState(null);

  useEffect(() => {
    Promise.all([
      apiFetch('/api/admin/settings'),
      apiFetch('/api/admin/categories').catch(() => ({ categories: [] })),
    ]).then(([settingsRes, catRes]) => {
      if (settingsRes.config?.general) setGeneral(settingsRes.config.general);
      if (settingsRes.config?.homepage) {
        setHomepage({
          heroCarousel: { ...DEFAULT_CAROUSEL, ...(settingsRes.config.homepage.heroCarousel || {}) },
          sections: settingsRes.config.homepage.sections || [],
        });
      }
      if (settingsRes.config?.theme) setTheme(settingsRes.config.theme);
      setCategories(catRes.categories || []);
    });
  }, []);

  async function handleLogoUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingLogo(true);
    setErr('');
    try {
      const asset = await uploadToCloudinary(file);
      setGeneral((prev) => ({ ...prev, logoUrl: asset.secure_url }));
      setMsg('Logo uploaded! Click "Save Changes" to publish it live.');
    } catch (error) {
      setErr(error.message);
    } finally {
      setUploadingLogo(false);
    }
  }

  function move(index, dir) {
    const arr = [...homepage.sections];
    const target = index + dir;
    if (target < 0 || target >= arr.length) return;
    [arr[index], arr[target]] = [arr[target], arr[index]];
    setHomepage((h) => ({ ...h, sections: arr }));
  }

  function updateSection(index, patch) {
    setHomepage((h) => ({
      ...h,
      sections: h.sections.map((s, i) => (i === index ? { ...s, ...patch } : s)),
    }));
  }

  function updateSectionData(index, key, val) {
    setHomepage((h) => ({
      ...h,
      sections: h.sections.map((s, i) =>
        i === index ? { ...s, data: { ...(s.data || {}), [key]: val } } : s
      ),
    }));
  }

  function addCategoryToSection(index, catName) {
    if (!catName) return;
    setHomepage((h) => ({
      ...h,
      sections: h.sections.map((s, i) => {
        if (i !== index) return s;
        const current = Array.isArray(s.data?.categories) ? s.data.categories : [];
        if (current.includes(catName)) return s;
        return { ...s, data: { ...(s.data || {}), categories: [...current, catName] } };
      }),
    }));
  }

  function removeCategoryFromSection(index, catName) {
    setHomepage((h) => ({
      ...h,
      sections: h.sections.map((s, i) => {
        if (i !== index) return s;
        const current = Array.isArray(s.data?.categories) ? s.data.categories : [];
        return { ...s, data: { ...(s.data || {}), categories: current.filter((c) => c !== catName) } };
      }),
    }));
  }

  function insertHeroSlide(mode) {
    const newHero =
      mode === 'html'
        ? {
            id: `sec-hero-${Date.now()}`,
            type: 'hero',
            visible: true,
            data: { mode: 'html', html: STARTER_HERO_HTML },
          }
        : {
            id: `sec-hero-${Date.now()}`,
            type: 'hero',
            visible: true,
            data: {
              mode: 'structured',
              eyebrow: 'HIGHLIGHT',
              headline: 'New Hero Slide Headline',
              subheadline: 'Add a short value proposition or announcement here.',
              primaryCtaLabel: 'Read More',
              primaryCtaUrl: '/blog',
              secondaryCtaLabel: 'Contact Me',
              secondaryCtaUrl: '/contact',
              backgroundImage: '',
            },
          };

    setHomepage((h) => {
      const arr = [...h.sections];
      let lastHeroIdx = -1;
      arr.forEach((s, i) => {
        if (s.type === 'hero' || s.type === 'hero_html') lastHeroIdx = i;
      });
      arr.splice(lastHeroIdx + 1, 0, newHero);
      return { ...h, sections: arr };
    });
  }

  function addFeaturedPostsBlock() {
    const newBlock = {
      id: `sec-posts-${Date.now()}`,
      type: 'featured_posts',
      visible: true,
      data: {
        title: 'Featured Category Posts',
        subtitle: 'Select one or more categories below to filter this section.',
        count: 3,
        categories: [],
        featuredOnly: false,
      },
    };
    setHomepage((h) => {
      const arr = [...h.sections];
      let lastIdx = -1;
      arr.forEach((s, i) => {
        if (s.type === 'featured_posts') lastIdx = i;
      });
      if (lastIdx >= 0) arr.splice(lastIdx + 1, 0, newBlock);
      else arr.push(newBlock);
      return { ...h, sections: arr };
    });
  }

  function addYouTubeHubBlock() {
    const newBlock = {
      id: `sec-youtube-${Date.now()}`,
      type: 'youtube_hub',
      visible: true,
      data: {
        title: 'YouTube Playlist Spotlight',
        subtitle: 'Filter videos by one or more categories below.',
        count: 3,
        categories: [],
        featuredOnly: false,
      },
    };
    setHomepage((h) => {
      const arr = [...h.sections];
      let lastIdx = -1;
      arr.forEach((s, i) => {
        if (s.type === 'youtube_hub') lastIdx = i;
      });
      if (lastIdx >= 0) arr.splice(lastIdx + 1, 0, newBlock);
      else arr.push(newBlock);
      return { ...h, sections: arr };
    });
  }

  function addCustomBlock() {
    setHomepage((h) => ({
      ...h,
      sections: [
        ...h.sections,
        { id: `sec-${Date.now()}`, type: 'custom_html', visible: true, data: { html: '<h2>Custom Spotlight</h2><p>Edit this HTML block.</p>' } },
      ],
    }));
  }

  async function saveAll() {
    setMsg('');
    setErr('');
    try {
      await Promise.all([
        apiFetch('/api/admin/settings/general', { method: 'PUT', body: JSON.stringify({ value: general }) }),
        apiFetch('/api/admin/settings/homepage', { method: 'PUT', body: JSON.stringify({ value: homepage }) }),
        apiFetch('/api/admin/settings/theme', { method: 'PUT', body: JSON.stringify({ value: theme }) }),
      ]);
      await refreshSite();
      setMsg('Front page layout, category post & YouTube blocks, logo & theme saved live.');
    } catch (e) {
      setErr(e.message);
    }
  }

  const visibleHeroCount = homepage.sections.filter((s) => (s.type === 'hero' || s.type === 'hero_html') && s.visible !== false).length;
  const carousel = homepage.heroCarousel || DEFAULT_CAROUSEL;
  const allCategoryNames = categories.map((c) => c.name);

  return (
    <div className="space-y-8 max-w-5xl">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Front Page, Logo &amp; Hero Carousel</h1>
          <p className="text-sm text-slate-500">Upload your logo &amp; punch line, build multiple Hero carousel slides, and stack multiple category-filtered Posts and YouTube Hub sections.</p>
        </div>
        <button onClick={saveAll} className="px-5 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-semibold inline-flex items-center gap-2 hover:bg-blue-700">
          <Save className="w-4 h-4" /> Save Changes
        </button>
      </div>

      {msg && <div className="p-3 rounded-xl bg-emerald-500/15 text-emerald-500 text-sm">{msg}</div>}
      {err && <div className="p-3 rounded-xl bg-rose-500/15 text-rose-500 text-sm">{err}</div>}

      {/* 1. Brand Logo & Punch Line */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-bold">Site Logo &amp; Punch Line</h2>
            <p className="text-xs text-slate-500">Shown in the top navigation bar and footer across every page.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <label className="px-3.5 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer hover:bg-blue-700">
              <Upload className="w-3.5 h-3.5" />
              {uploadingLogo ? 'Uploading...' : 'Upload Logo'}
              <input type="file" accept="image/*" onChange={handleLogoUpload} className="hidden" disabled={uploadingLogo} />
            </label>
            <button
              type="button"
              onClick={() => setPickerState({ open: true, target: { kind: 'logo' } })}
              className="px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <ImageIcon className="w-3.5 h-3.5" /> Media Library
            </button>
            {general.logoUrl && (
              <button
                type="button"
                onClick={() => setGeneral({ ...general, logoUrl: '' })}
                className="px-3 py-2 rounded-xl border border-rose-500/40 text-rose-500 text-xs font-semibold"
              >
                Remove
              </button>
            )}
          </div>
        </div>

        <div className="grid sm:grid-cols-12 gap-4 items-center p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60">
          <div className="sm:col-span-4 flex flex-col items-start">
            <span className="text-[10px] uppercase tracking-wider text-slate-400 mb-1.5">Live Header Preview</span>
            {general.logoUrl ? (
              <img src={general.logoUrl} alt="Logo" className="h-10 w-auto max-w-[190px] object-contain" />
            ) : (
              <span className="font-bold text-lg">{general.siteName || 'Ashish Jain'}</span>
            )}
            {general.punchline && (
              <span className="mt-1 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                {general.punchline}
              </span>
            )}
          </div>
          <div className="sm:col-span-4">
            <label className="block text-xs font-semibold mb-1">Logo Image URL</label>
            <input
              placeholder="Upload or paste image URL..."
              value={general.logoUrl || ''}
              onChange={(e) => setGeneral({ ...general, logoUrl: e.target.value })}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-mono"
            />
          </div>
          <div className="sm:col-span-4">
            <label className="block text-xs font-semibold mb-1">Punch Line (below logo)</label>
            <input
              placeholder="e.g. Practical Architecture & Tech Notes"
              value={general.punchline || ''}
              onChange={(e) => setGeneral({ ...general, punchline: e.target.value })}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
            />
          </div>
        </div>
      </section>

      {/* 2. Theme Appearance */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 grid sm:grid-cols-3 gap-4">
        <div>
          <label className="block text-xs font-semibold mb-1">Accent Color</label>
          <div className="flex items-center gap-2">
            <input type="color" value={theme.accentColor} onChange={(e) => setTheme({ ...theme, accentColor: e.target.value })} className="h-9 w-12 rounded cursor-pointer" />
            <input value={theme.accentColor} onChange={(e) => setTheme({ ...theme, accentColor: e.target.value })} className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-2 py-1.5 text-xs font-mono" />
          </div>
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1">Default Theme</label>
          <select value={theme.defaultMode} onChange={(e) => setTheme({ ...theme, defaultMode: e.target.value })} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm">
            <option value="dark">Executive Dark</option>
            <option value="light">Crisp Light</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1">Typography</label>
          <select value={theme.fontPairing} onChange={(e) => setTheme({ ...theme, fontPairing: e.target.value })} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm">
            <option value="editorial">Editorial Serif + Sans</option>
            <option value="modern">Pure Modern Sans</option>
          </select>
        </div>
      </section>

      {/* 3. Hero Carousel Settings */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-bold flex items-center gap-2">
              <Layers className="w-4 h-4 text-blue-500" /> Hero Carousel Settings
            </h2>
            <p className="text-xs text-slate-500">
              Add 2 or more visible Hero blocks below and they automatically render as an auto-playing carousel.
            </p>
          </div>
          <span className={`px-3 py-1 rounded-full text-xs font-semibold ${visibleHeroCount >= 2 ? 'bg-emerald-500/15 text-emerald-500' : 'bg-slate-100 dark:bg-slate-800 text-slate-500'}`}>
            {visibleHeroCount >= 2
              ? `Carousel Active · ${visibleHeroCount} slides · ${carousel.intervalSeconds}s`
              : `${visibleHeroCount} visible Hero slide (add 1+ more for carousel)`}
          </span>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 items-center pt-1">
          <label className="flex items-center gap-2 text-sm font-medium">
            <input
              type="checkbox"
              checked={carousel.autoplay !== false}
              onChange={(e) => setHomepage((h) => ({ ...h, heroCarousel: { ...carousel, autoplay: e.target.checked } }))}
            />
            Auto-play Carousel
          </label>

          <div>
            <label className="block text-xs font-semibold mb-1">Time Lapse (seconds)</label>
            <input
              type="number"
              min={1}
              max={60}
              value={carousel.intervalSeconds ?? 5}
              onChange={(e) =>
                setHomepage((h) => ({
                  ...h,
                  heroCarousel: { ...carousel, intervalSeconds: Math.max(1, Number(e.target.value) || 5) },
                }))
              }
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-1.5 text-sm font-mono"
            />
          </div>

          <label className="flex items-center gap-2 text-sm font-medium">
            <input
              type="checkbox"
              checked={carousel.pauseOnHover !== false}
              onChange={(e) => setHomepage((h) => ({ ...h, heroCarousel: { ...carousel, pauseOnHover: e.target.checked } }))}
            />
            Pause on Hover
          </label>

          <div className="flex items-center gap-4 text-sm">
            <label className="flex items-center gap-1.5">
              <input
                type="checkbox"
                checked={carousel.showArrows !== false}
                onChange={(e) => setHomepage((h) => ({ ...h, heroCarousel: { ...carousel, showArrows: e.target.checked } }))}
              />
              Arrows
            </label>
            <label className="flex items-center gap-1.5">
              <input
                type="checkbox"
                checked={carousel.showDots !== false}
                onChange={(e) => setHomepage((h) => ({ ...h, heroCarousel: { ...carousel, showDots: e.target.checked } }))}
              />
              Dots
            </label>
          </div>
        </div>
      </section>

      {/* 4. Homepage Sections List */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-bold">Homepage Sections &amp; Hero Slides</h2>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={addFeaturedPostsBlock}
              className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold inline-flex items-center gap-1 hover:bg-emerald-700"
            >
              <FileText className="w-3.5 h-3.5" /> Add Featured Posts Block
            </button>
            <button
              type="button"
              onClick={addYouTubeHubBlock}
              className="px-3 py-1.5 rounded-lg bg-red-600 text-white text-xs font-semibold inline-flex items-center gap-1 hover:bg-red-700"
            >
              <Youtube className="w-3.5 h-3.5" /> Add YouTube Hub Block
            </button>
            <button
              type="button"
              onClick={() => insertHeroSlide('html')}
              className="px-3 py-1.5 rounded-lg bg-violet-600 text-white text-xs font-semibold inline-flex items-center gap-1 hover:bg-violet-700"
            >
              <Code2 className="w-3.5 h-3.5" /> Add Hero HTML Slide
            </button>
            <button
              type="button"
              onClick={() => insertHeroSlide('structured')}
              className="px-3 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-semibold inline-flex items-center gap-1 hover:bg-blue-700"
            >
              <Plus className="w-3.5 h-3.5" /> Add Structured Hero Slide
            </button>
            <button
              type="button"
              onClick={addCustomBlock}
              className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold inline-flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" /> Add Custom HTML Block
            </button>
          </div>
        </div>

        {homepage.sections.map((sec, idx) => {
          const isHero = sec.type === 'hero' || sec.type === 'hero_html';
          const isFilterableFeed = sec.type === 'featured_posts' || sec.type === 'youtube_hub';
          const heroMode = sec.type === 'hero_html' || sec.data?.mode === 'html' ? 'html' : 'structured';
          const canDelete = isHero || isFilterableFeed || sec.type === 'custom_html';

          const selectedCats = Array.isArray(sec.data?.categories) ? sec.data.categories : [];
          const availableCats = allCategoryNames.filter((name) => !selectedCats.includes(name));
          const isYoutube = sec.type === 'youtube_hub';

          return (
            <div key={sec.id} className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-xs font-mono ${
                      isHero
                        ? 'bg-violet-600/15 text-violet-500'
                        : sec.type === 'featured_posts'
                          ? 'bg-emerald-600/15 text-emerald-500'
                          : isYoutube
                            ? 'bg-red-600/15 text-red-500'
                            : 'bg-blue-600/15 text-blue-500'
                    }`}
                  >
                    {isHero ? (heroMode === 'html' ? 'hero (HTML slide)' : 'hero (structured slide)') : sec.type}
                  </span>
                  {isFilterableFeed && (
                    <span className="text-xs text-slate-500">
                      {selectedCats.length === 0 ? 'All Categories' : `${selectedCats.length} categor${selectedCats.length === 1 ? 'y' : 'ies'}`} · {sec.data?.count || (isYoutube ? 3 : 6)} {isYoutube ? 'videos' : 'posts'}
                    </span>
                  )}
                  {!sec.visible && <span className="text-xs text-slate-400">(Hidden)</span>}
                </div>

                <div className="flex items-center gap-1">
                  {isHero && (
                    <div className="mr-2 flex rounded-lg border border-slate-300 dark:border-slate-700 overflow-hidden text-[11px]">
                      <button
                        type="button"
                        onClick={() => updateSectionData(idx, 'mode', 'structured')}
                        className={`px-2.5 py-1 font-semibold ${heroMode === 'structured' ? 'bg-blue-600 text-white' : ''}`}
                      >
                        Structured
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          updateSectionData(idx, 'mode', 'html');
                          if (!sec.data?.html) updateSectionData(idx, 'html', STARTER_HERO_HTML);
                        }}
                        className={`px-2.5 py-1 font-semibold ${heroMode === 'html' ? 'bg-violet-600 text-white' : ''}`}
                      >
                        Raw HTML
                      </button>
                    </div>
                  )}

                  <button type="button" onClick={() => move(idx, -1)} className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800"><ArrowUp className="w-4 h-4" /></button>
                  <button type="button" onClick={() => move(idx, 1)} className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800"><ArrowDown className="w-4 h-4" /></button>
                  <button type="button" onClick={() => updateSection(idx, { visible: !sec.visible })} className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800">
                    {sec.visible ? <Eye className="w-4 h-4 text-emerald-500" /> : <EyeOff className="w-4 h-4 text-slate-400" />}
                  </button>
                  {canDelete && (
                    <button
                      type="button"
                      onClick={() => setHomepage((h) => ({ ...h, sections: h.sections.filter((_, i) => i !== idx) }))}
                      className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-rose-500"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>

              {isHero && heroMode === 'structured' && (
                <div className="grid gap-3">
                  <input placeholder="Eyebrow" value={sec.data?.eyebrow || ''} onChange={(e) => updateSectionData(idx, 'eyebrow', e.target.value)} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-xs" />
                  <input placeholder="Headline" value={sec.data?.headline || ''} onChange={(e) => updateSectionData(idx, 'headline', e.target.value)} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm font-semibold" />
                  <textarea rows={2} placeholder="Subheadline" value={sec.data?.subheadline || ''} onChange={(e) => updateSectionData(idx, 'subheadline', e.target.value)} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-xs" />
                  <div className="grid sm:grid-cols-2 gap-2">
                    <input placeholder="Primary CTA Label" value={sec.data?.primaryCtaLabel || ''} onChange={(e) => updateSectionData(idx, 'primaryCtaLabel', e.target.value)} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-1.5 text-xs" />
                    <input placeholder="Primary CTA URL" value={sec.data?.primaryCtaUrl || ''} onChange={(e) => updateSectionData(idx, 'primaryCtaUrl', e.target.value)} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-1.5 text-xs" />
                    <input placeholder="Secondary CTA Label" value={sec.data?.secondaryCtaLabel || ''} onChange={(e) => updateSectionData(idx, 'secondaryCtaLabel', e.target.value)} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-1.5 text-xs" />
                    <input placeholder="Secondary CTA URL" value={sec.data?.secondaryCtaUrl || ''} onChange={(e) => updateSectionData(idx, 'secondaryCtaUrl', e.target.value)} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-1.5 text-xs" />
                  </div>
                  <div className="flex gap-2">
                    <input
                      placeholder="Optional Background Image URL (https://...)"
                      value={sec.data?.backgroundImage || ''}
                      onChange={(e) => updateSectionData(idx, 'backgroundImage', e.target.value)}
                      className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-1.5 text-xs font-mono"
                    />
                    <button
                      type="button"
                      onClick={() => setPickerState({ open: true, target: { kind: 'heroBg', idx } })}
                      className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs inline-flex items-center gap-1"
                    >
                      <ImageIcon className="w-3.5 h-3.5" /> Pick Image
                    </button>
                  </div>
                </div>
              )}

              {isHero && heroMode === 'html' && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span>Paste full HTML / inline CSS for this Hero carousel slide:</span>
                    <button
                      type="button"
                      onClick={() => setPreviewHeroId(previewHeroId === sec.id ? null : sec.id)}
                      className="text-blue-500 font-semibold hover:underline"
                    >
                      {previewHeroId === sec.id ? 'Hide Preview' : 'Preview Slide'}
                    </button>
                  </div>
                  <textarea
                    rows={7}
                    value={sec.data?.html || ''}
                    onChange={(e) => updateSectionData(idx, 'html', e.target.value)}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-xs font-mono"
                  />
                  {previewHeroId === sec.id && (
                    <div
                      className="rounded-2xl overflow-hidden border border-slate-300 dark:border-slate-700"
                      dangerouslySetInnerHTML={{ __html: sec.data?.html || '' }}
                    />
                  )}
                </div>
              )}

              {isFilterableFeed && (
                <div className="space-y-4">
                  <div className="grid sm:grid-cols-12 gap-3">
                    <input
                      placeholder={isYoutube ? 'Section Title (e.g. Stock Market Explainers)' : 'Section Title (e.g. AI & Architecture Deep Dives)'}
                      value={sec.data?.title || ''}
                      onChange={(e) => updateSectionData(idx, 'title', e.target.value)}
                      className="sm:col-span-5 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm font-medium"
                    />
                    <input
                      placeholder="Subtitle"
                      value={sec.data?.subtitle || ''}
                      onChange={(e) => updateSectionData(idx, 'subtitle', e.target.value)}
                      className="sm:col-span-5 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm"
                    />
                    <div className="sm:col-span-2">
                      <input
                        type="number"
                        min={1}
                        max={24}
                        title={isYoutube ? 'Max videos to show' : 'Max posts to show'}
                        value={sec.data?.count ?? (isYoutube ? 3 : 6)}
                        onChange={(e) =>
                          updateSectionData(idx, 'count', Math.min(24, Math.max(1, Number(e.target.value) || (isYoutube ? 3 : 6))))
                        }
                        className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm font-mono"
                        placeholder="Count"
                      />
                    </div>
                  </div>

                  {/* Multi-Category Dropdown Filter */}
                  <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                          Category Filter (1 or more)
                        </label>
                        <Link to="/admin/categories" className="text-[11px] font-semibold text-blue-500 hover:underline">
                          + Manage Categories
                        </Link>
                      </div>
                      <label className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300">
                        <input
                          type="checkbox"
                          checked={Boolean(sec.data?.featuredOnly)}
                          onChange={(e) => updateSectionData(idx, 'featuredOnly', e.target.checked)}
                        />
                        {isYoutube ? 'Pinned Featured Videos Only' : 'Pinned Featured Posts Only'}
                      </label>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        value=""
                        onChange={(e) => addCategoryToSection(idx, e.target.value)}
                        className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-medium min-w-[210px]"
                      >
                        <option value="">
                          {availableCats.length > 0 ? '+ Add category to filter...' : 'All categories selected'}
                        </option>
                        {availableCats.map((cat) => (
                          <option key={cat} value={cat}>{cat}</option>
                        ))}
                      </select>

                      {selectedCats.length === 0 ? (
                        <span className="text-xs text-slate-500">
                          Showing {isYoutube ? 'videos' : 'posts'} from <strong>All Categories</strong>
                        </span>
                      ) : (
                        <>
                          {selectedCats.map((cat) => (
                            <span
                              key={cat}
                              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold ${
                                isYoutube
                                  ? 'bg-red-500/15 text-red-600 dark:text-red-400'
                                  : 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                              }`}
                            >
                              {cat}
                              <button
                                type="button"
                                onClick={() => removeCategoryFromSection(idx, cat)}
                                aria-label={`Remove ${cat}`}
                                className="hover:text-rose-500"
                              >
                                <X className="w-3 h-3" />
                              </button>
                            </span>
                          ))}
                          <button
                            type="button"
                            onClick={() => updateSectionData(idx, 'categories', [])}
                            className="text-xs text-slate-400 hover:text-rose-500 ml-1"
                          >
                            Clear all
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {['resume_highlights', 'newsletter_cta'].includes(sec.type) && (
                <div className="grid sm:grid-cols-2 gap-3">
                  <input placeholder="Section Title" value={sec.data?.title || ''} onChange={(e) => updateSectionData(idx, 'title', e.target.value)} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm" />
                  <input placeholder="Subtitle" value={sec.data?.subtitle || ''} onChange={(e) => updateSectionData(idx, 'subtitle', e.target.value)} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm" />
                </div>
              )}

              {sec.type === 'custom_html' && (
                <textarea rows={4} value={sec.data?.html || ''} onChange={(e) => updateSectionData(idx, 'html', e.target.value)} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-xs font-mono" />
              )}
            </div>
          );
        })}
      </section>

      <MediaPickerModal
        open={pickerState.open}
        onClose={() => setPickerState({ open: false, target: null })}
        onSelect={(url) => {
          if (pickerState.target?.kind === 'logo') {
            setGeneral((prev) => ({ ...prev, logoUrl: url }));
          } else if (pickerState.target?.kind === 'heroBg') {
            updateSectionData(pickerState.target.idx, 'backgroundImage', url);
          }
        }}
      />
    </div>
  );
}
