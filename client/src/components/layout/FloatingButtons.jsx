import React, { useEffect, useState } from 'react';
import { ArrowUp, MessageCircle } from 'lucide-react';
import { useSite } from '../../context/SiteContext';

function WhatsAppIcon({ className = 'w-5 h-5' }) {
  return (
    <svg viewBox="0 0 32 32" fill="currentColor" className={className} aria-hidden="true">
      <path d="M16.004 3C8.832 3 3 8.828 3 16c0 2.54.736 4.91 2.004 6.912L3.5 29l6.262-1.472A12.93 12.93 0 0 0 16.004 29C23.172 29 29 23.172 29 16S23.172 3 16.004 3zm0 23.62c-2.164 0-4.18-.65-5.864-1.762l-.42-.276-3.716.874.892-3.614-.294-.444A10.556 10.556 0 0 1 5.384 16c0-5.854 4.764-10.62 10.62-10.62 5.856 0 10.616 4.766 10.616 10.62 0 5.854-4.76 10.62-10.616 10.62zm5.826-7.96c-.318-.16-1.888-.932-2.18-1.038-.292-.106-.504-.16-.716.16-.212.318-.822 1.038-1.008 1.25-.186.212-.372.238-.69.08-.318-.16-1.344-.496-2.56-1.58-.946-.844-1.584-1.886-1.77-2.204-.186-.318-.02-.49.14-.648.144-.144.318-.372.478-.558.16-.186.212-.318.318-.53.106-.212.054-.398-.026-.558-.08-.16-.716-1.726-.982-2.362-.258-.62-.52-.536-.716-.546-.186-.01-.398-.01-.61-.01s-.558.08-.85.398c-.292.318-1.114 1.09-1.114 2.656s1.14 3.08 1.3 3.292c.16.212 2.244 3.428 5.438 4.808.76.328 1.354.524 1.816.67.762.242 1.456.208 2.004.126.612-.092 1.888-.772 2.154-1.516.266-.744.266-1.382.186-1.516-.08-.134-.292-.214-.61-.374z" />
    </svg>
  );
}

export default function FloatingButtons() {
  const { site } = useSite();
  const [showTop, setShowTop] = useState(false);

  const wa = site?.general?.whatsapp || {};
  const showChannel = Boolean(wa.enabled && wa.channelUrl?.trim());
  const cleanChatDigits = String(wa.chatNumber || '').replace(/[^0-9]/g, '');
  const showDirectChat = Boolean(wa.directChatEnabled && cleanChatDigits.length >= 8);
  const allowScrollTop = wa.showScrollTop !== false;
  const isLeft = wa.position === 'bottom-left';

  useEffect(() => {
    if (!allowScrollTop) return undefined;
    const onScroll = () => setShowTop(window.scrollY > 360);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [allowScrollTop]);

  if (!showChannel && !showDirectChat && !(allowScrollTop && showTop)) {
    return null;
  }

  const chatHref = showDirectChat
    ? `https://wa.me/${cleanChatDigits}${wa.chatPrefill ? `?text=${encodeURIComponent(wa.chatPrefill)}` : ''}`
    : '';

  return (
    <div
      className={`no-print fixed floating-safe-bottom z-40 flex flex-col gap-2.5 ${
        isLeft ? 'left-4 sm:left-6 items-start' : 'right-4 sm:right-6 items-end'
      }`}
    >
      {allowScrollTop && showTop && (
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          aria-label="Back to top"
          title="Back to top"
          className="w-11 h-11 rounded-full border border-slate-300/80 dark:border-slate-700/80 bg-white/90 dark:bg-slate-900/90 text-slate-700 dark:text-slate-200 backdrop-blur-md shadow-lg hover:scale-105 active:scale-95 transition flex items-center justify-center"
        >
          <ArrowUp className="w-4 h-4" />
        </button>
      )}

      {showDirectChat && (
        <a
          href={chatHref}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Message on WhatsApp"
          title="Message directly on WhatsApp"
          className="group inline-flex items-center gap-2 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-600/25 h-11 px-3.5 sm:px-4 text-xs font-semibold hover:scale-105 active:scale-95 transition"
        >
          <MessageCircle className="w-4 h-4 shrink-0" />
          <span className="hidden sm:inline">WhatsApp Chat</span>
        </a>
      )}

      {showChannel && (
        <a
          href={wa.channelUrl.trim()}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={wa.tooltip || wa.label || 'Join WhatsApp Channel'}
          title={wa.tooltip || wa.label || 'Join WhatsApp Channel'}
          className="group relative inline-flex items-center gap-2.5 rounded-full bg-[#25D366] hover:bg-[#1ebe5d] text-slate-950 font-bold shadow-xl shadow-[#25D366]/30 h-12 px-3.5 sm:px-5 hover:scale-105 active:scale-95 transition"
        >
          <span className="relative flex h-6 w-6 items-center justify-center shrink-0">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white/60 opacity-75" />
            <WhatsAppIcon className="relative w-6 h-6 text-slate-950" />
          </span>
          <span className="hidden sm:flex flex-col text-left leading-tight">
            <span className="text-xs font-extrabold">{wa.label || 'WhatsApp Channel'}</span>
            {wa.tooltip && (
              <span className="text-[10px] font-medium text-slate-900/80 max-w-[165px] truncate">
                {wa.tooltip}
              </span>
            )}
          </span>
        </a>
      )}
    </div>
  );
}
