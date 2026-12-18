import React, { useEffect, useState } from 'react';
import { Image as ImageIcon, Save, Trash2, Upload } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { useSite } from '../../context/SiteContext';
import MediaPickerModal, { uploadToCloudinary } from '../../components/admin/MediaPickerModal';

export default function AdminSettingsPage() {
  const { refreshSite } = useSite();
  const [general, setGeneral] = useState(null);
  const [adsense, setAdsense] = useState(null);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [mediaOpen, setMediaOpen] = useState(false);

  useEffect(() => {
    apiFetch('/api/admin/settings').then((res) => {
      setGeneral(res.config?.general || { social: {}, seo: {} });
      setAdsense(res.config?.adsense || { enabled: false, publisherId: '', adsTxt: '', slots: { header: {}, midArticle: {}, sidebar: {}, footer: {} } });
    });
  }, []);

  if (!general || !adsense) return <div>Loading settings...</div>;

  async function handleLogoUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingLogo(true);
    setErr('');
    try {
      const asset = await uploadToCloudinary(file);
      setGeneral((prev) => ({ ...prev, logoUrl: asset.secure_url }));
      setMsg('Logo uploaded to Cloudinary. Click "Save All" to publish it live.');
    } catch (error) {
      setErr(error.message);
    } finally {
      setUploadingLogo(false);
    }
  }

  async function save() {
    setMsg('');
    setErr('');
    try {
      await Promise.all([
        apiFetch('/api/admin/settings/general', { method: 'PUT', body: JSON.stringify({ value: general }) }),
        apiFetch('/api/admin/settings/adsense', { method: 'PUT', body: JSON.stringify({ value: adsense }) }),
      ]);
      await refreshSite();
      setMsg('Site settings, Logo, Punch Line & Google AdSense configuration saved.');
    } catch (error) {
      setErr(error.message);
    }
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
      {err && <div className="p-3 rounded-xl bg-rose-500/15 text-rose-500 text-sm">{err}</div>}

      {/* Brand Logo & Punch Line */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
        <div>
          <h2 className="font-bold">Site Logo &amp; Punch Line</h2>
          <p className="text-xs text-slate-500">Upload a PNG/SVG/WebP logo via Cloudinary and set the punch line shown directly underneath it in the header and footer.</p>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-5 p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60">
          <div className="flex flex-col items-start min-w-[200px]">
            <span className="text-[10px] uppercase tracking-wider text-slate-400 mb-2">Header Preview</span>
            {general.logoUrl ? (
              <img src={general.logoUrl} alt="Site logo preview" className="h-10 w-auto max-w-[200px] object-contain" />
            ) : (
              <span className="font-bold text-lg">{general.siteName || 'Site Name'}</span>
            )}
            {general.punchline && (
              <span className="mt-1 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                {general.punchline}
              </span>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            <label className="px-3.5 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer hover:bg-blue-700">
              <Upload className="w-3.5 h-3.5" />
              {uploadingLogo ? 'Uploading...' : 'Upload Logo'}
              <input type="file" accept="image/*" onChange={handleLogoUpload} className="hidden" disabled={uploadingLogo} />
            </label>
            <button
              type="button"
              onClick={() => setMediaOpen(true)}
              className="px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <ImageIcon className="w-3.5 h-3.5" /> Choose from Library
            </button>
            {general.logoUrl && (
              <button
                type="button"
                onClick={() => setGeneral({ ...general, logoUrl: '' })}
                className="px-3 py-2 rounded-xl border border-rose-500/40 text-rose-500 text-xs font-semibold inline-flex items-center gap-1"
              >
                <Trash2 className="w-3.5 h-3.5" /> Remove
              </button>
            )}
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold mb-1">Logo Image URL (auto-filled on upload)</label>
            <input
              placeholder="https://res.cloudinary.com/..."
              value={general.logoUrl || ''}
              onChange={(e) => setGeneral({ ...general, logoUrl: e.target.value })}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-xs font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Punch Line (shown directly below logo)</label>
            <input
              placeholder="e.g. Architecture, AI Systems & Candid Tech Notes"
              value={general.punchline || ''}
              onChange={(e) => setGeneral({ ...general, punchline: e.target.value })}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm"
            />
          </div>
        </div>
      </section>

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

      <MediaPickerModal
        open={mediaOpen}
        onClose={() => setMediaOpen(false)}
        onSelect={(url) => setGeneral((prev) => ({ ...prev, logoUrl: url }))}
      />
    </div>
  );
}
