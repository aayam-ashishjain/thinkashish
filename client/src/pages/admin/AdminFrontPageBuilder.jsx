import React, { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, Eye, EyeOff, Plus, Save, Trash2 } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { useSite } from '../../context/SiteContext';

export default function AdminFrontPageBuilder() {
  const { refreshSite } = useSite();
  const [homepage, setHomepage] = useState({ sections: [] });
  const [theme, setTheme] = useState({ defaultMode: 'dark', accentColor: '#2563eb', fontPairing: 'editorial', showReadingProgress: true });
  const [msg, setMsg] = useState('');

  useEffect(() => {
    apiFetch('/api/admin/settings').then((res) => {
      if (res.config?.homepage) setHomepage(res.config.homepage);
      if (res.config?.theme) setTheme(res.config.theme);
    });
  }, []);

  function move(index, dir) {
    const arr = [...homepage.sections];
    const target = index + dir;
    if (target < 0 || target >= arr.length) return;
    [arr[index], arr[target]] = [arr[target], arr[index]];
    setHomepage({ sections: arr });
  }

  function updateSection(index, patch) {
    const arr = homepage.sections.map((s, i) => (i === index ? { ...s, ...patch } : s));
    setHomepage({ sections: arr });
  }

  function updateSectionData(index, key, val) {
    const arr = homepage.sections.map((s, i) =>
      i === index ? { ...s, data: { ...(s.data || {}), [key]: val } } : s
    );
    setHomepage({ sections: arr });
  }

  function addCustomBlock() {
    setHomepage({
      sections: [
        ...homepage.sections,
        { id: `sec-${Date.now()}`, type: 'custom_html', visible: true, data: { html: '<h2>Custom Spotlight</h2><p>Edit this HTML block.</p>' } },
      ],
    });
  }

  async function saveAll() {
    setMsg('');
    await Promise.all([
      apiFetch('/api/admin/settings/homepage', { method: 'PUT', body: JSON.stringify({ value: homepage }) }),
      apiFetch('/api/admin/settings/theme', { method: 'PUT', body: JSON.stringify({ value: theme }) }),
    ]);
    await refreshSite();
    setMsg('Front page layout & theme saved live.');
  }

  return (
    <div className="space-y-8 max-w-4xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Front Page Customizer &amp; Theme</h1>
          <p className="text-sm text-slate-500">Reorder homepage blocks, edit hero copy, and tune colors/typography.</p>
        </div>
        <button onClick={saveAll} className="px-5 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-semibold inline-flex items-center gap-2">
          <Save className="w-4 h-4" /> Save Changes
        </button>
      </div>

      {msg && <div className="p-3 rounded-xl bg-emerald-500/15 text-emerald-500 text-sm">{msg}</div>}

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

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-bold">Homepage Sections</h2>
          <button onClick={addCustomBlock} className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold inline-flex items-center gap-1">
            <Plus className="w-3.5 h-3.5" /> Add Custom HTML Block
          </button>
        </div>

        {homepage.sections.map((sec, idx) => (
          <div key={sec.id} className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full text-xs font-mono bg-blue-600/15 text-blue-500">{sec.type}</span>
                {!sec.visible && <span className="text-xs text-slate-400">(Hidden)</span>}
              </div>
              <div className="flex items-center gap-1">
                <button onClick={() => move(idx, -1)} className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800"><ArrowUp className="w-4 h-4" /></button>
                <button onClick={() => move(idx, 1)} className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800"><ArrowDown className="w-4 h-4" /></button>
                <button onClick={() => updateSection(idx, { visible: !sec.visible })} className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800">
                  {sec.visible ? <Eye className="w-4 h-4 text-emerald-500" /> : <EyeOff className="w-4 h-4 text-slate-400" />}
                </button>
                {sec.type === 'custom_html' && (
                  <button
                    onClick={() => setHomepage({ sections: homepage.sections.filter((_, i) => i !== idx) })}
                    className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-rose-500"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>

            {sec.type === 'hero' && (
              <div className="grid gap-3">
                <input placeholder="Eyebrow" value={sec.data?.eyebrow || ''} onChange={(e) => updateSectionData(idx, 'eyebrow', e.target.value)} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-xs" />
                <input placeholder="Headline" value={sec.data?.headline || ''} onChange={(e) => updateSectionData(idx, 'headline', e.target.value)} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm font-semibold" />
                <textarea rows={2} placeholder="Subheadline" value={sec.data?.subheadline || ''} onChange={(e) => updateSectionData(idx, 'subheadline', e.target.value)} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-xs" />
                <div className="grid sm:grid-cols-2 gap-2">
                  <input placeholder="Primary CTA Label" value={sec.data?.primaryCtaLabel || ''} onChange={(e) => updateSectionData(idx, 'primaryCtaLabel', e.target.value)} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-1.5 text-xs" />
                  <input placeholder="Primary CTA URL" value={sec.data?.primaryCtaUrl || ''} onChange={(e) => updateSectionData(idx, 'primaryCtaUrl', e.target.value)} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-1.5 text-xs" />
                </div>
              </div>
            )}

            {['featured_posts', 'youtube_hub', 'resume_highlights', 'newsletter_cta'].includes(sec.type) && (
              <div className="grid sm:grid-cols-2 gap-3">
                <input placeholder="Section Title" value={sec.data?.title || ''} onChange={(e) => updateSectionData(idx, 'title', e.target.value)} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm" />
                <input placeholder="Subtitle" value={sec.data?.subtitle || ''} onChange={(e) => updateSectionData(idx, 'subtitle', e.target.value)} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm" />
              </div>
            )}

            {sec.type === 'custom_html' && (
              <textarea rows={4} value={sec.data?.html || ''} onChange={(e) => updateSectionData(idx, 'html', e.target.value)} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-xs font-mono" />
            )}
          </div>
        ))}
      </section>
    </div>
  );
}
