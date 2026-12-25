import React, { useEffect, useState } from 'react';
import { Download, Printer, Mail, MapPin, Globe, BookOpen } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { setPageMeta } from '../lib/seo';

export default function ResumePage() {
  const [resume, setResume] = useState(null);

  useEffect(() => {
    setPageMeta({ title: 'Executive Resume', description: 'Professional experience, competencies, publications, and downloadable PDF resume.' });
    apiFetch('/api/public/resume')
      .then((res) => setResume(res.resume || {}))
      .catch(() => setResume({}));
  }, []);

  if (!resume) return <div className="max-w-4xl mx-auto px-4 py-16 text-slate-500">Loading resume...</div>;

  return (
    <div className="fluid-shell max-w-5xl py-6 sm:py-10">
      <div className="no-print flex flex-wrap items-center justify-between gap-3 mb-6">
        <h1 className="text-2xl font-bold">Executive Resume</h1>
        <div className="flex gap-2">
          {resume.pdfUrl && (
            <a
              href={resume.pdfUrl}
              target="_blank"
              rel="noreferrer"
              className="px-4 py-2 rounded-xl text-sm font-semibold border border-slate-300 dark:border-slate-700 inline-flex items-center gap-2"
            >
              <Download className="w-4 h-4" /> Uploaded PDF
            </a>
          )}
          <button
            onClick={() => window.print()}
            className="px-4 py-2 rounded-xl text-sm font-semibold text-white inline-flex items-center gap-2"
            style={{ backgroundColor: 'var(--accent-color)' }}
          >
            <Printer className="w-4 h-4" /> Print / Save as PDF
          </button>
        </div>
      </div>

      <div className="print-container rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-10 lg:p-12 shadow-sm space-y-8 sm:space-y-10">
        <header className="border-b border-slate-200 dark:border-slate-800 pb-6">
          <h2 className="fluid-page-title font-bold tracking-tight">{resume.fullName}</h2>
          <p className="mt-2 text-lg font-medium" style={{ color: 'var(--accent-color)' }}>{resume.headline}</p>
          <div className="mt-4 flex flex-wrap gap-4 text-xs text-slate-600 dark:text-slate-400">
            {resume.location && <span className="inline-flex items-center gap-1"><MapPin className="w-3.5 h-3.5" /> {resume.location}</span>}
            {resume.email && <span className="inline-flex items-center gap-1"><Mail className="w-3.5 h-3.5" /> {resume.email}</span>}
            {resume.website && <span className="inline-flex items-center gap-1"><Globe className="w-3.5 h-3.5" /> {resume.website}</span>}
          </div>
        </header>

        {resume.summary && (
          <section>
            <h3 className="text-xs font-bold uppercase tracking-widest text-slate-500 mb-3">Executive Summary</h3>
            <p className="text-sm sm:text-base text-slate-700 dark:text-slate-300 leading-relaxed">{resume.summary}</p>
          </section>
        )}

        {resume.coreCompetencies?.length > 0 && (
          <section>
            <h3 className="text-xs font-bold uppercase tracking-widest text-slate-500 mb-3">Core Competencies</h3>
            <div className="flex flex-wrap gap-2">
              {resume.coreCompetencies.map((item) => (
                <span key={item} className="px-3 py-1 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200">
                  {item}
                </span>
              ))}
            </div>
          </section>
        )}

        {resume.experience?.length > 0 && (
          <section>
            <h3 className="text-xs font-bold uppercase tracking-widest text-slate-500 mb-5">Experience</h3>
            <div className="space-y-6 border-l-2 border-slate-200 dark:border-slate-800 pl-6">
              {resume.experience.map((exp) => (
                <div key={exp.id || exp.role} className="relative">
                  <span
                    className="w-3 h-3 rounded-full absolute -left-[31px] top-1.5"
                    style={{ backgroundColor: 'var(--accent-color)' }}
                  />
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h4 className="font-bold text-lg">{exp.role}</h4>
                    <span className="text-xs font-semibold text-slate-500">{exp.period}</span>
                  </div>
                  <div className="text-sm text-slate-600 dark:text-slate-400">{exp.company}{exp.location ? ` · ${exp.location}` : ''}</div>
                  {exp.highlights?.length > 0 && (
                    <ul className="mt-2.5 list-disc pl-5 space-y-1.5 text-sm text-slate-700 dark:text-slate-300">
                      {exp.highlights.map((h, i) => <li key={i}>{h}</li>)}
                    </ul>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        {resume.publications?.length > 0 && (
          <section>
            <h3 className="text-xs font-bold uppercase tracking-widest text-slate-500 mb-4">Books &amp; Publications</h3>
            <div className="grid sm:grid-cols-2 gap-4">
              {resume.publications.map((pub) => (
                <div key={pub.id || pub.title} className="p-4 rounded-xl border border-slate-200 dark:border-slate-800">
                  <div className="font-bold text-sm flex items-center gap-2">
                    <BookOpen className="w-4 h-4 shrink-0" style={{ color: 'var(--accent-color)' }} />
                    {pub.url ? <a href={pub.url} target="_blank" rel="noreferrer" className="hover:underline">{pub.title}</a> : pub.title}
                  </div>
                  <div className="text-xs text-slate-500 mt-1">{pub.publisher} {pub.year ? `· ${pub.year}` : ''}</div>
                </div>
              ))}
            </div>
          </section>
        )}

        {resume.education?.length > 0 && (
          <section>
            <h3 className="text-xs font-bold uppercase tracking-widest text-slate-500 mb-3">Education</h3>
            <div className="space-y-2">
              {resume.education.map((edu) => (
                <div key={edu.id || edu.degree} className="flex justify-between text-sm">
                  <div>
                    <span className="font-semibold">{edu.degree}</span>
                    <span className="text-slate-500"> — {edu.institution}</span>
                  </div>
                  <span className="text-xs text-slate-500">{edu.year}</span>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
