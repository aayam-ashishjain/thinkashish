import React, { useEffect, useState } from 'react';
import { Plus, Save, Trash2 } from 'lucide-react';
import { apiFetch } from '../../lib/api';

export default function AdminResumePage() {
  const [resume, setResume] = useState(null);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    apiFetch('/api/admin/settings').then((res) => setResume(res.config?.resume || { experience: [], coreCompetencies: [], publications: [], education: [] }));
  }, []);

  if (!resume) return <div>Loading resume editor...</div>;

  async function save() {
    await apiFetch('/api/admin/settings/resume', { method: 'PUT', body: JSON.stringify({ value: resume }) });
    setMsg('Resume updated live.');
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Resume Editor</h1>
        <button onClick={save} className="px-5 py-2 rounded-xl bg-blue-600 text-white text-sm font-semibold inline-flex items-center gap-2">
          <Save className="w-4 h-4" /> Save Resume
        </button>
      </div>
      {msg && <div className="p-3 rounded-xl bg-emerald-500/15 text-emerald-500 text-sm">{msg}</div>}

      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 grid sm:grid-cols-2 gap-4">
        <input placeholder="Full Name" value={resume.fullName || ''} onChange={(e) => setResume({ ...resume, fullName: e.target.value })} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm" />
        <input placeholder="Headline" value={resume.headline || ''} onChange={(e) => setResume({ ...resume, headline: e.target.value })} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm" />
        <input placeholder="Location" value={resume.location || ''} onChange={(e) => setResume({ ...resume, location: e.target.value })} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm" />
        <input placeholder="Direct PDF Resume URL (optional)" value={resume.pdfUrl || ''} onChange={(e) => setResume({ ...resume, pdfUrl: e.target.value })} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm" />
        <textarea rows={3} placeholder="Executive Summary" value={resume.summary || ''} onChange={(e) => setResume({ ...resume, summary: e.target.value })} className="sm:col-span-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm" />
        <input
          placeholder="Core Competencies (comma separated)"
          value={(resume.coreCompetencies || []).join(', ')}
          onChange={(e) => setResume({ ...resume, coreCompetencies: e.target.value.split(',').map((s) => s.trim()).filter(Boolean) })}
          className="sm:col-span-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm"
        />
      </div>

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
            <div className="grid sm:grid-cols-3 gap-2">
              <input placeholder="Role" value={exp.role} onChange={(e) => { const arr = [...resume.experience]; arr[idx] = { ...arr[idx], role: e.target.value }; setResume({ ...resume, experience: arr }); }} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-1.5 text-sm" />
              <input placeholder="Company" value={exp.company} onChange={(e) => { const arr = [...resume.experience]; arr[idx] = { ...arr[idx], company: e.target.value }; setResume({ ...resume, experience: arr }); }} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-1.5 text-sm" />
              <div className="flex gap-2">
                <input placeholder="Period" value={exp.period} onChange={(e) => { const arr = [...resume.experience]; arr[idx] = { ...arr[idx], period: e.target.value }; setResume({ ...resume, experience: arr }); }} className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-1.5 text-sm" />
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
    </div>
  );
}
