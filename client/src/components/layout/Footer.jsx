import React from 'react';
import { Link } from 'react-router-dom';
import { useSite } from '../../context/SiteContext';
import AdSlot from '../ads/AdSlot';
import NewsletterBox from '../newsletter/NewsletterBox';

export default function Footer() {
  const { site } = useSite();
  const general = site?.general || {};
  const social = general.social || {};
  const footerMenu = site?.menus?.footer || [];

  return (
    <footer className="no-print border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 mt-16 sm:mt-20 pb-20 sm:pb-6">
      <div className="fluid-container pt-8">
        <AdSlot slotKey="footer" />
      </div>
      <div className="fluid-container py-10 sm:py-12 grid gap-10 grid-cols-1 sm:grid-cols-2 lg:grid-cols-12">
        <div className="lg:col-span-4">
          {general.logoUrl ? (
            <img
              src={general.logoUrl}
              alt={general.siteName || 'Logo'}
              className="h-9 w-auto max-w-[180px] object-contain"
            />
          ) : (
            <h3 className="font-bold text-lg text-slate-900 dark:text-white">{general.siteName || 'Ashish Jain'}</h3>
          )}
          {general.punchline && (
            <div className="mt-1 text-xs font-semibold" style={{ color: 'var(--accent-color)' }}>
              {general.punchline}
            </div>
          )}
          <p className="mt-2.5 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            {general.ownerBio || general.tagline}
          </p>
        </div>

        <div className="lg:col-span-2">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">Quick Links</h4>
          <ul className="space-y-2 text-sm">
            {footerMenu.map((item) => (
              <li key={item.id || item.label}>
                {item.external ? (
                  <a href={item.url} target="_blank" rel="noreferrer" className="text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white">
                    {item.label}
                  </a>
                ) : (
                  <Link to={item.url} className="text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white">
                    {item.label}
                  </Link>
                )}
              </li>
            ))}
            <li>
              <Link to="/admin" className="text-slate-500 hover:text-slate-900 dark:hover:text-white text-xs">
                Admin Login
              </Link>
            </li>
          </ul>
        </div>

        <div className="lg:col-span-2">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">Connect</h4>
          <div className="flex flex-wrap gap-2">
            {Object.entries(social)
              .filter(([, url]) => Boolean(url))
              .map(([platform, url]) => (
                <a
                  key={platform}
                  href={url}
                  target="_blank"
                  rel="noreferrer"
                  className="px-3 py-1.5 rounded-lg text-xs font-medium capitalize border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-slate-400 dark:hover:border-slate-600"
                >
                  {platform}
                </a>
              ))}
          </div>
        </div>

        <div className="sm:col-span-2 lg:col-span-4">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">Mailing List</h4>
          <p className="text-xs text-slate-600 dark:text-slate-400 mb-3">
            New articles and notes delivered straight to your inbox.
          </p>
          <NewsletterBox compact source="footer" buttonLabel="Join" />
        </div>
      </div>
      <div className="border-t border-slate-200 dark:border-slate-800 py-5 text-center text-xs text-slate-500 px-4">
        © {new Date().getFullYear()} {general.ownerName || general.siteName}. All rights reserved.
      </div>
    </footer>
  );
}
