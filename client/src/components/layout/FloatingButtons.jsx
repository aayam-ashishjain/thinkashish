import React, { useEffect, useState } from 'react';
import { ArrowUp, CheckCircle2, Mail, MessageCircle, X } from 'lucide-react';
import { useSite } from '../../context/SiteContext';
import { apiFetch } from '../../lib/api';

function WhatsAppIcon({ className = 'w-5 h-5' }) {
  return (
    <svg viewBox="0 0 32 32" fill="currentColor" className={className} aria-hidden="true">
      <path d="M16.01 3.2c-7.07 0-12.81 5.74-12.81 12.81 0 2.26.59 4.46 1.71 6.4L3.1 29l6.78-1.78a12.76 12.76 0 0 0 6.13 1.56h.01c7.07 0 12.81-5.74 12.81-12.81 0-3.42-1.33-6.64-3.75-9.05A12.73 12.73 0 0 0 16.01 3.2zm0 23.42h-.01a10.6 10.6 0 0 1-5.41-1.48l-.39-.23-4.02 1.06 1.07-3.92-.25-.4a10.58 10.58 0 0 1-1.63-5.64c0-5.86 4.77-10.63 10.64-10.63 2.84 0 5.51 1.11 7.52 3.12a10.56 10.56 0 0 1 3.11 7.52c0 5.87-4.77 10.6-10.63 10.6zm5.83-7.95c-.32-.16-1.89-.93-2.18-1.04-.29-.11-.5-.16-.72.16-.21.32-.83 1.04-1.01 1.25-.19.21-.37.24-.69.08-.32-.16-1.35-.5-2.57-1.59-.95-.85-1.59-1.9-1.78-2.22-.19-.32-.02-.49.14-.65.14-.14.32-.37.48-.56.16-.19.21-.32.32-.53.11-.21.05-.4-.03-.56-.08-.16-.72-1.73-.98-2.37-.26-.62-.52-.54-.72-.55h-.61c-.21 0-.56.08-.85.4-.29.32-1.12 1.09-1.12 2.67 0 1.57 1.15 3.1 1.31 3.31.16.21 2.26 3.45 5.47 4.84.76.33 1.36.53 1.82.68.76.24 1.46.21 2.01.13.61-.09 1.89-.77 2.16-1.52.27-.75.27-1.39.19-1.52-.08-.13-.29-.21-.61-.37z" />
    </svg>
  );
}

export default function FloatingButtons() {
  const { site } = useSite();
  const wa = site?.whatsapp || {};
  const [showTop, setShowTop] = useState(false);
  const [subModalOpen, setSubModalOpen] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', website_hp: '' });
  const [status, setStatus] = useState({ loading: false, msg: '', err: '' });

  useEffect(() => {
    const onScroll = () => setShowTop(window.scrollY > 420);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  async function handleSubscribe(e) {
    e.preventDefault();
    setStatus({ loading: true, msg: '', err: '' });
    try {
      const res = await apiFetch('/api/public/newsletter', {
        method: 'POST',
        body: JSON.stringify({ ...form, source: 'floating_modal' }),
      });
      setStatus({ loading: false, msg: res.message, err: '' });
      setForm({ name: '', email: '', website_hp: '' });
    } catch (err) {
      setStatus({ loading: false, msg: '', err: err.message });
    }
  }

  const sideClass = wa.position === 'left' ? 'left-4 sm:left-6 items-start' : 'right-4 sm:right-6 items-end';
  const hasChannel = Boolean(wa.enabled && wa.channelUrl?.trim());
  const cleanPhone = String(wa.phoneNumber || '').replace(/[^0-9]/g, '');
  const hasDirectChat = Boolean(wa.enabled && wa.showDirectChat && cleanPhone.length >= 8);
  const directChatUrl = hasDirectChat
    ? `https://wa.me/${cleanPhone}${wa.prefillMessage ? `?text=${encodeURIComponent(wa.prefillMessage)}` : ''}`
    : '';

  const showNewsletter = wa.showNewsletterFab !== false;
  const showScrollTop = wa.showScrollTop !== false && showTop;

  if (!hasChannel && !hasDirectChat && !showNewsletter && !showScrollTop) return null;

  return (
    <>
      <div className={`no-print fixed safe-fab-bottom z-40 flex flex-col gap-2.5 ${sideClass}`}>
        {showScrollTop && (
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            aria-label="Scroll to top"
            className="w-11 h-11 rounded-full border border-slate-300 dark:border-slate-700 bg-white/90 dark:bg-slate-900/90 text-slate-700 dark:text-slate-200 backdrop-blur-md shadow-lg hover:scale-105 transition flex items-center justify-center"
          >
            <ArrowUp className="w-4 h-4" />
          </button>
        )}

        {showNewsletter && (
          <button
            type="button"
            onClick={() => {
              setStatus({ loading: false, msg: '', err: '' });
              setSubModalOpen(true);
            }}
            aria-label="Subscribe to Newsletter"
            className="group h-11 rounded-full text-white shadow-lg hover:scale-105 transition flex items-center gap-2 px-3.5 sm:px-4"
            style={{ backgroundColor: 'var(--accent-color)' }}
          >
            <Mail className="w-4 h-4 shrink-0" />
            <span className="hidden sm:inline text-xs font-semibold whitespace-nowrap">Subscribe</span>
          </button>
        )}

        {hasDirectChat && (
          <a
            href={directChatUrl}
            target="_blank"
            rel="noreferrer"
            aria-label="Chat on WhatsApp"
            className="h-11 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white shadow-lg hover:scale-105 transition flex items-center gap-2 px-3.5 sm:px-4"
          >
            <MessageCircle className="w-4 h-4 shrink-0" />
            <span className="hidden sm:inline text-xs font-semibold whitespace-nowrap">WhatsApp Chat</span>
          </a>
        )}

        {hasChannel && (
          <a
            href={wa.channelUrl}
            target="_blank"
            rel="noreferrer"
            aria-label={wa.channelLabel || 'Join WhatsApp Channel'}
            className="h-12 rounded-full bg-[#25D366] hover:bg-[#20bd5a] text-slate-950 font-bold shadow-xl hover:scale-105 transition flex items-center gap-2 px-3.5 sm:px-4"
          >
            <WhatsAppIcon className="w-5 h-5 shrink-0" />
            <span className="hidden sm:inline text-xs font-bold whitespace-nowrap">
              {wa.channelLabel || 'Join WhatsApp Channel'}
            </span>
          </a>
        )}
      </div>

      {/* Quick Subscribe Modal */}
      {subModalOpen && (
        <div className="no-print fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 sm:p-7 shadow-2xl space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-xl font-bold">Join the Mailing List</h3>
                <p className="mt-1 text-xs text-slate-500">
                  Get new articles, architecture breakdowns, and YouTube explainers straight in your inbox. Unsubscribe anytime in 1 click.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSubModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubscribe} className="space-y-3">
              <input
                type="text"
                tabIndex={-1}
                autoComplete="off"
                value={form.website_hp}
                onChange={(e) => setForm({ ...form, website_hp: e.target.value })}
                className="hidden"
              />
              <input
                placeholder="Your first name (optional)"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3.5 py-2.5 text-sm"
              />
              <input
                required
                type="email"
                placeholder="you@company.com"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3.5 py-2.5 text-sm"
              />
              {status.msg && (
                <div className="text-sm text-emerald-500 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 shrink-0" /> {status.msg}
                </div>
              )}
              {status.err && <div className="text-sm text-rose-500">{status.err}</div>}
              <button
                disabled={status.loading}
                className="w-full py-2.5 rounded-xl text-sm font-semibold text-white disabled:opacity-60"
                style={{ backgroundColor: 'var(--accent-color)' }}
              >
                {status.loading ? 'Subscribing...' : 'Subscribe Free'}
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
