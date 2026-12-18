import React, { useEffect, useState } from 'react';
import { ExternalLink, FileUp, Loader2, Plus, Save, Sparkles, Trash2 } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { uploadToCloudinary } from '../../components/admin/MediaPickerModal';

function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const base64 = result.includes(',') ? result.split(',')[1] : result;
      resolve(base64);
    };
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });
}

export default function AdminResumePage() {
  const [resume, setResume] = useState(null);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [importing, setImporting] = useState(false);
  const [importStep, setImportStep] = useState('');
  const [uploadPdfToCloud, setUploadPdfToCloud] = useState(true);
  const [publishImmediately, setPublishImmediately] = useState(true);

  useEffect(() => {
    apiFetch('/api/admin/settings').then((res) =>
      setResume(
        res.config?.resume || {
          experience: [],
          coreCompetencies: [],
          publications: [],
          education: [],
        }
      )
    );
  }, []);

  if (!resume) return <div>Loading resume editor...</div>;

  async function handleResumeFileImport(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (file.size > 8 * 1024 * 1024) {
      setErr('File is larger than 8 MB. Please upload a smaller PDF/DOCX file.');
      return;
    }

    setImporting(true);
    setMsg('');
    setErr('');

    try {
      let uploadedPdfUrl = resume.pdfUrl || '';
      const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');

      // 1. Optional: store the original PDF on Cloudinary for the public "Uploaded PDF" download button
      if (isPdf && uploadPdfToCloud) {
        setImportStep('Uploading PDF to Cloudinary for public download...');
        try {
          const asset = await uploadToCloudinary(file, { folder: 'thinkpress-resumes' });
          uploadedPdfUrl = asset.secure_url;
        } catch (cloudErr) {
          console.warn('Cloudinary PDF upload skipped:', cloudErr.message);
        }
      }

      // 2. Send file to backend AI parser & importer
      setImportStep('Extracting experience, skills, publications & education...');
      const fileBase64 = await fileToBase64(file);
      const res = await apiFetch('/api/admin/ai/import-resume', {
        method: 'POST',
        body: JSON.stringify({
          fileName: file.name,
          mimeType: file.type,
          fileBase64,
          pdfUrl: uploadedPdfUrl,
          autoSave: publishImmediately,
        }),
      });

      setResume(res.resume);
      setMsg(
        res.saved
          ? `Resume imported (${res.model}) and published live! Review any details below or open /resume.`
          : `Resume parsed (${res.model}). Review the fields below and click "Save Resume" to publish.`
      );
    } catch (error) {
      setErr(error.message);
    } finally {
      setImporting(false);
      setImportStep('');
    }
  }

  async function save() {
    setMsg('');
    setErr('');
    try {
      await apiFetch('/api/admin/settings/resume', { method: 'PUT', body: JSON.stringify({ value: resume }) });
      setMsg('Resume saved and live on /resume.');
    } catch (error) {
      setErr(error.message);
    }
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Resume Manager &amp; Importer</h1>
          <p className="text-sm text-slate-500">Upload your PDF/DOCX resume to auto-populate the interactive Resume page, or edit fields manually.</p>
        </div>
        <div className="flex items-center gap-2">
          <a
            href="/resume"
            target="_blank"
            rel="noreferrer"
            className="px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold inline-flex items-center gap-1.5"
          >
            View Live Resume <ExternalLink className="w-3.5 h-3.5" />
          </a>
          <button onClick={save} className="px-5 py-2 rounded-xl bg-blue-600 text-white text-sm font-semibold inline-flex items-center gap-2 hover:bg-blue-700">
            <Save className="w-4 h-4" /> Save Resume
          </button>
        </div>
      </div>

      {msg && <div className="p-3 rounded-xl bg-emerald-500/15 text-emerald-500 text-sm">{msg}</div>}
      {err && <div className="p-3 rounded-xl bg-rose-500/15 text-rose-500 text-sm">{err}</div>}

      {/* Upload & Auto-Import Resume Card */}
      <section className="rounded-2xl border-2 border-dashed border-blue-500/40 bg-blue-500/5 dark:bg-blue-950/20 p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <h2 className="font-bold flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-blue-500" /> Upload &amp; Auto-Import Resume
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Supports <strong>PDF</strong>, <strong>Word (.docx)</strong>, <strong>TXT / Markdown</strong>, or <strong>JSON</strong>. Extracts your summary, skills, timeline, publications, and education automatically.
            </p>
          </div>

          <label className={`px-4 py-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer hover:opacity-90 ${importing ? 'opacity-60 pointer-events-none' : ''}`}>
            {importing ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileUp className="w-4 h-4" />}
            {importing ? 'Importing...' : 'Choose Resume File'}
            <input
              type="file"
              accept=".pdf,.docx,.txt,.md,.json,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
              onChange={handleResumeFileImport}
              disabled={importing}
              className="hidden"
            />
          </label>
        </div>

        <div className="flex flex-wrap gap-5 text-xs text-slate-600 dark:text-slate-300">
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={uploadPdfToCloud} onChange={(e) => setUploadPdfToCloud(e.target.checked)} />
            Also host uploaded PDF on Cloudinary for the public "Download PDF" button
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={publishImmediately} onChange={(e) => setPublishImmediately(e.target.checked)} />
            Publish live immediately after import
          </label>
        </div>

        {importStep && <div className="text-xs font-medium text-blue-500">{importStep}</div>}
      </section>

      {/* Core Profile Details */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 grid sm:grid-cols-2 gap-4">
        <input placeholder="Full Name" value={resume.fullName || ''} onChange={(e) => setResume({ ...resume, fullName: e.target.value })} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm" />
        <input placeholder="Headline" value={resume.headline || ''} onChange={(e) => setResume({ ...resume, headline: e.target.value })} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm" />
        <input placeholder="Location" value={resume.location || ''} onChange={(e) => setResume({ ...resume, location: e.target.value })} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm" />
        <input placeholder="Email" value={resume.email || ''} onChange={(e) => setResume({ ...resume, email: e.target.value })} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm" />
        <input placeholder="Website URL" value={resume.website || ''} onChange={(e) => setResume({ ...resume, website: e.target.value })} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm" />
        <input placeholder="Downloadable PDF Resume URL" value={resume.pdfUrl || ''} onChange={(e) => setResume({ ...resume, pdfUrl: e.target.value })} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-xs font-mono" />
        <textarea rows={3} placeholder="Executive Summary" value={resume.summary || ''} onChange={(e) => setResume({ ...resume, summary: e.target.value })} className="sm:col-span-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm" />
        <input
          placeholder="Core Competencies (comma separated)"
          value={(resume.coreCompetencies || []).join(', ')}
          onChange={(e) => setResume({ ...resume, coreCompetencies: e.target.value.split(',').map((s) => s.trim()).filter(Boolean) })}
          className="sm:col-span-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm"
        />
      </div>

      {/* Experience Timeline */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-bold">Experience Timeline</h2>
          <button
            onClick={() => setResume({ ...resume, experience: [{ id: `exp-${Date.now()}`, role: '', company: '', period: '', location: '', highlights: [''] }, ...(resume.experience || [])] })}
            className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold inline-flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" /> Add Role
          </button>
        </div>

        {(resume.experience || []).map((exp, idx) => (
          <div key={exp.id || idx} className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3">
            <div className="grid sm:grid-cols-4 gap-2">
              <input placeholder="Role" value={exp.role || ''} onChange={(e) => { const arr = [...resume.experience]; arr[idx] = { ...arr[idx], role: e.target.value }; setResume({ ...resume, experience: arr }); }} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-1.5 text-sm" />
              <input placeholder="Company" value={exp.company || ''} onChange={(e) => { const arr = [...resume.experience]; arr[idx] = { ...arr[idx], company: e.target.value }; setResume({ ...resume, experience: arr }); }} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-1.5 text-sm" />
              <input placeholder="Period" value={exp.period || ''} onChange={(e) => { const arr = [...resume.experience]; arr[idx] = { ...arr[idx], period: e.target.value }; setResume({ ...resume, experience: arr }); }} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-1.5 text-sm" />
              <div className="flex gap-2">
                <input placeholder="Location" value={exp.location || ''} onChange={(e) => { const arr = [...resume.experience]; arr[idx] = { ...arr[idx], location: e.target.value }; setResume({ ...resume, experience: arr }); }} className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-1.5 text-sm" />
                <button onClick={() => setResume({ ...resume, experience: resume.experience.filter((_, i) => i !== idx) })} className="text-rose-500 p-1.5"><Trash2 className="w-4 h-4" /></button>
              </div>
            </div>
            <textarea
              rows={3}
              placeholder="Bullet highlights (one per line)"
              value={(exp.highlights || []).join('\n')}
              onChange={(e) => { const arr = [...resume.experience]; arr[idx] = { ...arr[idx], highlights: e.target.value.split('\n').filter(Boolean) }; setResume({ ...resume, experience: arr }); }}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-xs"
            />
          </div>
        ))}
      </div>

      {/* Books & Publications */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-bold">Books &amp; Publications</h2>
          <button
            onClick={() => setResume({ ...resume, publications: [...(resume.publications || []), { id: `pub-${Date.now()}`, title: '', publisher: '', year: '', url: '' }] })}
            className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold inline-flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" /> Add Publication
          </button>
        </div>

        {(resume.publications || []).map((pub, idx) => (
          <div key={pub.id || idx} className="grid sm:grid-cols-12 gap-2 items-center">
            <input placeholder="Title" value={pub.title || ''} onChange={(e) => { const arr = [...resume.publications]; arr[idx] = { ...arr[idx], title: e.target.value }; setResume({ ...resume, publications: arr }); }} className="sm:col-span-4 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-1.5 text-sm" />
            <input placeholder="Publisher" value={pub.publisher || ''} onChange={(e) => { const arr = [...resume.publications]; arr[idx] = { ...arr[idx], publisher: e.target.value }; setResume({ ...resume, publications: arr }); }} className="sm:col-span-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-1.5 text-sm" />
            <input placeholder="Year" value={pub.year || ''} onChange={(e) => { const arr = [...resume.publications]; arr[idx] = { ...arr[idx], year: e.target.value }; setResume({ ...resume, publications: arr }); }} className="sm:col-span-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-1.5 text-sm" />
            <input placeholder="Link (optional)" value={pub.url || ''} onChange={(e) => { const arr = [...resume.publications]; arr[idx] = { ...arr[idx], url: e.target.value }; setResume({ ...resume, publications: arr }); }} className="sm:col-span-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-1.5 text-xs" />
            <button onClick={() => setResume({ ...resume, publications: resume.publications.filter((_, i) => i !== idx) })} className="sm:col-span-1 justify-self-end text-rose-500 p-1.5"><Trash2 className="w-4 h-4" /></button>
          </div>
        ))}
      </div>

      {/* Education */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-bold">Education</h2>
          <button
            onClick={() => setResume({ ...resume, education: [...(resume.education || []), { id: `edu-${Date.now()}`, degree: '', institution: '', year: '' }] })}
            className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold inline-flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" /> Add Education
          </button>
        </div>

        {(resume.education || []).map((edu, idx) => (
          <div key={edu.id || idx} className="grid sm:grid-cols-12 gap-2 items-center">
            <input placeholder="Degree / Certification" value={edu.degree || ''} onChange={(e) => { const arr = [...resume.education]; arr[idx] = { ...arr[idx], degree: e.target.value }; setResume({ ...resume, education: arr }); }} className="sm:col-span-5 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-1.5 text-sm" />
            <input placeholder="Institution" value={edu.institution || ''} onChange={(e) => { const arr = [...resume.education]; arr[idx] = { ...arr[idx], institution: e.target.value }; setResume({ ...resume, education: arr }); }} className="sm:col-span-4 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-1.5 text-sm" />
            <input placeholder="Year" value={edu.year || ''} onChange={(e) => { const arr = [...resume.education]; arr[idx] = { ...arr[idx], year: e.target.value }; setResume({ ...resume, education: arr }); }} className="sm:col-span-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-1.5 text-sm" />
            <button onClick={() => setResume({ ...resume, education: resume.education.filter((_, i) => i !== idx) })} className="sm:col-span-1 justify-self-end text-rose-500 p-1.5"><Trash2 className="w-4 h-4" /></button>
          </div>
        ))}
      </div>
    </div>
  );
}
