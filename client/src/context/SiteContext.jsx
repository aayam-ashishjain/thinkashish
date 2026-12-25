import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { apiFetch } from '../lib/api';

const SiteContext = createContext(null);

const DEFAULT_BOOTSTRAP = {
  general: {
    siteName: 'Ashish Jain',
    tagline: 'Technology Leadership & Architecture',
    ownerName: 'Ashish Jain',
    social: {},
    seo: {},
  },
  theme: { defaultMode: 'dark', accentColor: '#2563eb', fontPairing: 'editorial', showReadingProgress: true },
  adsense: { enabled: false, publisherId: '', slots: {} },
  menus: { header: [], footer: [] },
  homepage: { sections: [] },
  whatsapp: {
    enabled: false,
    channelUrl: '',
    channelLabel: 'Join WhatsApp Channel',
    showDirectChat: false,
    phoneNumber: '',
    prefillMessage: '',
    position: 'right',
    showNewsletterFab: true,
    showScrollTop: true,
  },
  categories: [],
};

export function SiteProvider({ children }) {
  const [site, setSite] = useState(DEFAULT_BOOTSTRAP);
  const [ready, setReady] = useState(false);
  const [darkMode, setDarkMode] = useState(() => {
    const saved = localStorage.getItem('tp_theme_mode');
    return saved ? saved === 'dark' : true;
  });

  const refreshSite = useCallback(async () => {
    try {
      const data = await apiFetch('/api/public/bootstrap');
      setSite({ ...DEFAULT_BOOTSTRAP, ...data });
      if (data?.theme?.accentColor) {
        document.documentElement.style.setProperty('--accent-color', data.theme.accentColor);
      }
      if (!localStorage.getItem('tp_theme_mode') && data?.theme?.defaultMode) {
        setDarkMode(data.theme.defaultMode === 'dark');
      }
    } catch (err) {
      console.error('Bootstrap fetch failed:', err.message);
    } finally {
      setReady(true);
    }
  }, []);

  useEffect(() => {
    refreshSite();
  }, [refreshSite]);

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) root.classList.add('dark');
    else root.classList.remove('dark');
    localStorage.setItem('tp_theme_mode', darkMode ? 'dark' : 'light');
  }, [darkMode]);

  useEffect(() => {
    const pubId = site?.adsense?.publisherId;
    if (!site?.adsense?.enabled || !pubId) return;
    if (document.querySelector('script[src*="adsbygoogle.js"]')) return;
    const script = document.createElement('script');
    script.async = true;
    script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${pubId}`;
    script.crossOrigin = 'anonymous';
    document.head.appendChild(script);
  }, [site?.adsense]);

  const toggleDarkMode = () => setDarkMode((prev) => !prev);

  return (
    <SiteContext.Provider value={{ site, ready, darkMode, toggleDarkMode, refreshSite }}>
      <div className={site?.theme?.fontPairing === 'editorial' ? 'font-editorial' : ''}>
        {children}
      </div>
    </SiteContext.Provider>
  );
}

export function useSite() {
  return useContext(SiteContext);
}
