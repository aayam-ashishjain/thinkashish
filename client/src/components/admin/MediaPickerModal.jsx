import React, { useEffect, useState } from 'react';
import { Upload, X } from 'lucide-react';
import { apiFetch } from '../../lib/api';

export async function uploadToCloudinary(file, options = {}) {
  const folder = options.folder || 'thinkpress';
  const sig = await apiFetch('/api/admin/media/signature', {
    method: 'POST',
    body: JSON.stringify({ folder }),
  });

  const isImage = Boolean(file?.type?.startsWith('image/'));
  const resourceType = isImage ? 'image' : 'raw';

  const fd = new FormData();
  fd.append('file', file);
  fd.append('api_key', sig.apiKey);
  fd.append('timestamp', String(sig.timestamp));
  fd.append('signature', sig.signature);
  fd.append('folder', sig.folder);

  const uploadRes = await fetch(`https://api.cloudinary.com/v1_1/${sig.cloudName}/${resourceType}/upload`, {
    method: 'POST',
    body: fd,
  });
  const data = await uploadRes.json();
  if (!uploadRes.ok) throw new Error(data?.error?.message || 'Cloudinary upload failed');

  // Only apply automatic WebP/AVIF transform to image assets (never corrupt PDFs or raw files)
  const finalUrl = isImage
    ? data.secure_url.replace('/upload/', '/upload/f_auto,q_auto/')
    : data.secure_url;

  const saved = await apiFetch('/api/admin/media', {
    method: 'POST',
    body: JSON.stringify({
      public_id: data.public_id,
      secure_url: finalUrl,
      format: data.format || (file.name?.split('.').pop() || ''),
      width: data.width || 0,
      height: data.height || 0,
      bytes: data.bytes || 0,
    }),
  });
  return saved.asset;
}

export default function MediaPickerModal({ open, onClose, onSelect }) {
  const [assets, setAssets] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    apiFetch('/api/admin/media')
      .then((res) => setAssets((res.assets || []).filter((a) => !['pdf', 'docx', 'doc'].includes((a.format || '').toLowerCase()))))
      .catch((err) => setError(err.message));
  }, [open]);

  if (!open) return null;

  async function handleFileChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError('');
    try {
      const asset = await uploadToCloudinary(file);
      setAssets((prev) => [asset, ...prev]);
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
      <div className="w-full max-w-3xl rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <h3 className="font-bold">Cloudinary Media Library</h3>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 max-h-[75vh] overflow-y-auto">
          <label className="flex items-center justify-center gap-2 border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-xl p-6 cursor-pointer hover:border-blue-500">
            <Upload className="w-5 h-5 text-blue-500" />
            <span className="text-sm font-medium">
              {uploading ? 'Uploading to Cloudinary...' : 'Click to upload image (auto WebP optimized)'}
            </span>
            <input type="file" accept="image/*" onChange={handleFileChange} className="hidden" disabled={uploading} />
          </label>

          {error && <p className="text-sm text-rose-500">{error}</p>}

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
            {assets.map((a) => (
              <button
                key={a.id}
                type="button"
                onClick={() => {
                  onSelect(a.secure_url);
                  onClose();
                }}
                className="group relative aspect-square rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 hover:ring-2 hover:ring-blue-500"
              >
                <img src={a.secure_url} alt={a.alt_text || ''} className="w-full h-full object-cover" />
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
