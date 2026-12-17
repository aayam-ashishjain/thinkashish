import React, { useEffect, useState } from 'react';
import { Copy, Trash2, Upload } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { uploadToCloudinary } from '../../components/admin/MediaPickerModal';

export default function AdminMediaPage() {
  const [assets, setAssets] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [err, setErr] = useState('');

  async function load() {
    const res = await apiFetch('/api/admin/media');
    setAssets(res.assets || []);
  }

  useEffect(() => {
    load();
  }, []);

  async function handleUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setErr('');
    try {
      await uploadToCloudinary(file);
      await load();
    } catch (error) {
      setErr(error.message);
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Cloudinary Media Library</h1>
        <label className="px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer">
          <Upload className="w-4 h-4" /> {uploading ? 'Uploading...' : 'Upload Image'}
          <input type="file" accept="image/*" onChange={handleUpload} className="hidden" disabled={uploading} />
        </label>
      </div>
      {err && <div className="p-3 rounded-xl bg-rose-500/15 text-rose-500 text-sm">{err}</div>}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
        {assets.map((a) => (
          <div key={a.id} className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
            <img src={a.secure_url} alt={a.alt_text || ''} className="w-full aspect-square object-cover" />
            <div className="p-2.5 flex items-center justify-between text-xs">
              <button onClick={() => navigator.clipboard.writeText(a.secure_url)} className="inline-flex items-center gap-1 text-blue-500 font-semibold">
                <Copy className="w-3.5 h-3.5" /> Copy URL
              </button>
              <button onClick={async () => { await apiFetch(`/api/admin/media/${a.id}`, { method: 'DELETE' }); load(); }} className="text-rose-500">
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
