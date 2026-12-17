import React, { useEffect, useState } from 'react';
import { Save } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { useSite } from '../../context/SiteContext';

export default function AdminSettingsPage() {
  const { refreshSite } = useSite();
  const [general, setGeneral] = useState(null);
  const [adsense, setAdsense] = useState(null);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    apiFetch('/api/admin/settings').then((res) => {
      setGeneral(res.config?.general || { social: {}, seo: {} });
      setAdsense(res.config?.adsense || { enabled: false, publisherId: '', adsTxt: '', slots: { header: {}, midArticle: {}, sidebar: {}, footer: {} } });
    });
  }, []);

  if (!general || !adsense) return <div>Loading settings...</div>;

  async function save() {
    await Promise.all([
      apiFetch('/api/admin/settings/general', { method: 'PUT', body: JSON.stringify({ value: general }) }),
      apiFetch('/api/admin/settings/adsense', { method: 'PUT', body: JSON.stringify({ value: adsense }) }),
    ]);
    await refreshSite();
    setMsg('Site settings & Google AdSense configuration saved.');
  }

  return (
    <div className="space-y-8 max-w-4xl">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Site Settings &amp; Google AdSense</h1>
        <button onClick={save} className="px-5 py-2 rounded-xl bg-blue-600 text-white text-sm font-semibold inline-flex items-center gap-2">
          <Save className="w-4 h-4" /> Save All
        </button>
      </div>
      {msg && <div className="p-3 rounded-xl bg-emerald-500/15 text-emerald-500 text-sm">{msg}</div>}

      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
        <h2 className="font-bold">Brand &amp; Social Profiles</h2>
        <div className="grid sm:grid-cols-2 gap-4">
          <input placeholder="Site Name" value={general.siteName || ''} onChange={(e) => setGeneral({ ...general, siteName: e.target.value })} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm" />
          <input placeholder="Production Site URL (https://...)" value={general.siteUrl || ''} onChange={(e) => setGeneral({ ...general, siteUrl: e.target.value })} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm" />
          <input placeholder="Owner Name" value={general.ownerName || ''} onChange={(e) => setGeneral({ ...general, ownerName: e.target.value })} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm" />
          <input placeholder="YouTube Channel ID (UC...)" value={general.youtubeChannelId || ''} onChange={(e) => setGeneral({ ...general, youtubeChannelId: e.target.value })} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm font-mono" />
          <textarea rows={2} placeholder="Short Author Bio" value={general.ownerBio || ''} onChange={(e) => setGeneral({ ...general, ownerBio: e.target.value })} className="sm:col-span-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm" />
        </div>

        <div className="grid sm:grid-cols-2 gap-3 pt-2">
          {['linkedin', 'twitter', 'youtube', 'github', 'facebook'].map((key) => (
            <input
              key={key}
              placeholder={`${key} profile URL`}
              value={general.social?.[key] || ''}
              onChange={(e) => setGeneral({ ...general, social: { ...(general.social || {}), [key]: e.target.value } })}
              className="rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-xs"
            />
          ))}
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-bold">Google AdSense Manager</h2>
            <p className="text-xs text-slate-500">Auto-injects AdSense script at Cloudflare Edge and serves /ads.txt live.</p>
          </div>
          <label className="flex items-center gap-2 text-sm font-semibold">
            <input type="checkbox" checked={Boolean(adsense.enabled)} onChange={(e) => setAdsense({ ...adsense, enabled: e.target.checked })} />
            Enable AdSense
          </label>
        </div>

        <input
          placeholder="Publisher ID (ca-pub-xxxxxxxxxxxxxxxx)"
          value={adsense.publisherId || ''}
          onChange={(e) => setAdsense({ ...adsense, publisherId: e.target.value })}
          className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm font-mono"
        />

        <div>
          <label className="block text-xs font-semibold mb-1">/ads.txt Content</label>
          <textarea
            rows={3}
            value={adsense.adsTxt || ''}
            onChange={(e) => setAdsense({ ...adsense, adsTxt: e.target.value })}
            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-xs font-mono"
          />
        </div>

        <div className="grid sm:grid-cols-2 gap-3">
          {['header', 'midArticle', 'sidebar', 'footer'].map((slot) => (
            <div key={slot} className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2">
              <label className="flex items-center justify-between text-xs font-bold uppercase">
                <span>{slot} Slot</span>
                <input
                  type="checkbox"
                  checked={Boolean(adsense.slots?.[slot]?.enabled)}
                  onChange={(e) =>
                    setAdsense({
                      ...adsense,
                      slots: { ...adsense.slots, [slot]: { ...(adsense.slots?.[slot] || {}), enabled: e.target.checked } },
                    })
                  }
                />
              </label>
              <input
                placeholder="Ad Unit Slot ID (numeric)"
                value={adsense.slots?.[slot]?.slotId || ''}
                onChange={(e) =>
                  setAdsense({
                    ...adsense,
                    slots: { ...adsense.slots, [slot]: { ...(adsense.slots?.[slot] || {}), slotId: e.target.value } },
                  })
                }
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-2.5 py-1.5 text-xs font-mono"
              />
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
