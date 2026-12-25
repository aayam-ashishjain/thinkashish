import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ChevronDown, Menu, Moon, Search, Sun, X, Shield } from 'lucide-react';
import { useSite } from '../../context/SiteContext';
import { useAuth } from '../../context/AuthContext';

export default function Navbar() {
  const { site, darkMode, toggleDarkMode } = useSite();
  const { user } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const navigate = useNavigate();

  const general = site?.general || {};
  const siteName = general.siteName || 'Ashish Jain';
  const logoUrl = general.logoUrl || '';
  const punchline = general.punchline || '';

  const headerMenu = site?.menus?.header?.length
    ? site.menus.header
    : [
        { id: 'h1', label: 'Home', url: '/' },
        { id: 'h2', label: 'Blog', url: '/blog' },
        { id: 'h3', label: 'Videos', url: '/videos' },
        { id: 'h4', label: 'Resume', url: '/resume' },
        { id: 'h5', label: 'Contact', url: '/contact' },
      ];

  function handleSearch(e) {
    e.preventDefault();
    if (!query.trim()) return;
    setSearchOpen(false);
    navigate(`/blog?q=${encodeURIComponent(query.trim())}`);
    setQuery('');
  }

  return (
    <header className="no-print sticky top-0 z-40 border-b border-slate-200/80 dark:border-slate-800/80 bg-white/85 dark:bg-slate-950/85 backdrop-blur-md">
      <div className="fluid-shell min-h-[4.25rem] py-2 flex items-center justify-between gap-3">
        <Link to="/" className="flex flex-col items-start group min-w-0">
          {logoUrl ? (
            <img
              src={logoUrl}
              alt={siteName}
              className="h-8 sm:h-9 w-auto max-w-[160px] sm:max-w-[200px] object-contain"
            />
          ) : (
            <div className="flex items-center gap-2.5 min-w-0">
              <span
                className="w-8 h-8 rounded-lg flex items-center justify-center text-white font-bold text-sm shadow-sm shrink-0"
                style={{ backgroundColor: 'var(--accent-color)' }}
              >
                {siteName.slice(0, 1).toUpperCase()}
              </span>
              <span className="font-bold tracking-tight text-base sm:text-lg text-slate-900 dark:text-white leading-none truncate">
                {siteName}
              </span>
            </div>
          )}
          {punchline && (
            <span className="mt-0.5 text-[10px] sm:text-[11px] font-medium tracking-tight text-slate-500 dark:text-slate-400 leading-tight max-w-[190px] sm:max-w-[260px] truncate">
              {punchline}
            </span>
          )}
        </Link>

        {/* Desktop Multi-Level Menu */}
        <nav className="hidden lg:flex items-center gap-1">
          {headerMenu.map((item) => {
            const hasChildren = Array.isArray(item.children) && item.children.length > 0;
            return (
              <div key={item.id || item.label} className="relative group">
                {item.external ? (
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noreferrer"
                    className="px-3.5 py-2 rounded-lg text-sm font-medium text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/70 inline-flex items-center gap-1 transition"
                  >
                    {item.label}
                  </a>
                ) : (
                  <Link
                    to={item.url}
                    className="px-3.5 py-2 rounded-lg text-sm font-medium text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/70 inline-flex items-center gap-1 transition"
                  >
                    {item.label}
                    {hasChildren && <ChevronDown className="w-3.5 h-3.5 opacity-60" />}
                  </Link>
                )}

                {hasChildren && (
                  <div className="invisible opacity-0 group-hover:visible group-hover:opacity-100 transition-all duration-150 absolute left-0 top-full pt-2 min-w-[210px]">
                    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xl p-1.5">
                      {item.children.map((sub) =>
                        sub.external ? (
                          <a
                            key={sub.id || sub.label}
                            href={sub.url}
                            target="_blank"
                            rel="noreferrer"
                            className="block px-3 py-2 text-sm rounded-lg text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                          >
                            {sub.label}
                          </a>
                        ) : (
                          <Link
                            key={sub.id || sub.label}
                            to={sub.url}
                            className="block px-3 py-2 text-sm rounded-lg text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                          >
                            {sub.label}
                          </Link>
                        )
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            onClick={() => setSearchOpen((s) => !s)}
            aria-label="Search articles"
            className="p-2.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <Search className="w-4 h-4" />
          </button>

          <button
            onClick={toggleDarkMode}
            aria-label="Toggle theme"
            className="p-2.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          {user && (
            <Link
              to="/admin"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-white"
              style={{ backgroundColor: 'var(--accent-color)' }}
            >
              <Shield className="w-3.5 h-3.5" /> Admin
            </Link>
          )}

          <button
            onClick={() => setMobileOpen((o) => !o)}
            className="lg:hidden p-2.5 rounded-lg text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label="Menu"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Inline Search Bar */}
      {searchOpen && (
        <div className="border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 px-4 py-3">
          <form onSubmit={handleSearch} className="max-w-2xl mx-auto flex gap-2">
            <input
              type="search"
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search articles, topics, architecture notes..."
              className="flex-1 min-w-0 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-lg text-sm font-semibold text-white shrink-0"
              style={{ backgroundColor: 'var(--accent-color)' }}
            >
              Search
            </button>
          </form>
        </div>
      )}

      {/* Mobile / Tablet Drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-4 py-4 space-y-1 max-h-[75dvh] overflow-y-auto shadow-xl">
          {headerMenu.map((item) => (
            <div key={item.id || item.label}>
              {item.external ? (
                <a
                  href={item.url}
                  target="_blank"
                  rel="noreferrer"
                  onClick={() => setMobileOpen(false)}
                  className="block py-2.5 px-2 rounded-lg text-base font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-900"
                >
                  {item.label}
                </a>
              ) : (
                <Link
                  to={item.url}
                  onClick={() => setMobileOpen(false)}
                  className="block py-2.5 px-2 rounded-lg text-base font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-900"
                >
                  {item.label}
                </Link>
              )}
              {item.children?.length > 0 && (
                <div className="pl-4 space-y-1 border-l border-slate-200 dark:border-slate-800 ml-3 mb-2">
                  {item.children.map((sub) => (
                    <Link
                      key={sub.id || sub.label}
                      to={sub.url}
                      onClick={() => setMobileOpen(false)}
                      className="block py-2 px-2 text-sm text-slate-600 dark:text-slate-400"
                    >
                      {sub.label}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          ))}
          {user && (
            <Link
              to="/admin"
              onClick={() => setMobileOpen(false)}
              className="mt-2 block text-center py-2.5 rounded-xl text-sm font-semibold text-white"
              style={{ backgroundColor: 'var(--accent-color)' }}
            >
              Open Admin Dashboard
            </Link>
          )}
        </div>
      )}
    </header>
  );
}
