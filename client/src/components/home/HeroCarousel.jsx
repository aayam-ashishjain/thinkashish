import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ChevronLeft, ChevronRight, Sparkles } from 'lucide-react';

function renderCtaLink(label, url, className, style) {
  if (!label) return null;
  const isExternal = /^https?:\/\//i.test(url || '');
  if (isExternal) {
    return (
      <a href={url} target="_blank" rel="noreferrer" className={className} style={style}>
        {label} <ArrowRight className="w-4 h-4" />
      </a>
    );
  }
  return (
    <Link to={url || '/blog'} className={className} style={style}>
      {label} <ArrowRight className="w-4 h-4" />
    </Link>
  );
}

function HeroSlideContent({ section }) {
  const d = section?.data || {};
  const isHtmlMode = section.type === 'hero_html' || d.mode === 'html';

  if (isHtmlMode) {
    return (
      <div
        className="w-full min-h-[260px] sm:min-h-[340px] rounded-2xl sm:rounded-3xl overflow-hidden border border-slate-200 dark:border-slate-800 shadow-xl"
        dangerouslySetInnerHTML={{ __html: d.html || '' }}
      />
    );
  }

  return (
    <div className="relative overflow-hidden rounded-2xl sm:rounded-3xl border border-slate-200 dark:border-slate-800 bg-gradient-to-br from-slate-900 via-slate-950 to-slate-900 text-white p-6 sm:p-10 lg:p-14 shadow-xl min-h-[280px] sm:min-h-[340px] flex flex-col justify-center">
      {d.backgroundImage ? (
        <>
          <img
            src={d.backgroundImage}
            alt=""
            className="pointer-events-none absolute inset-0 w-full h-full object-cover opacity-35"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-slate-950/90 via-slate-950/75 to-slate-950/40" />
        </>
      ) : (
        <div
          className="pointer-events-none absolute -top-24 -right-24 w-72 sm:w-96 h-72 sm:h-96 rounded-full opacity-25 blur-3xl"
          style={{ backgroundColor: 'var(--accent-color)' }}
        />
      )}

      <div className="relative max-w-3xl">
        {d.eyebrow && (
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-[11px] sm:text-xs font-semibold tracking-wider uppercase bg-white/10 text-blue-300 mb-4 sm:mb-6">
            <Sparkles className="w-3.5 h-3.5 shrink-0" /> {d.eyebrow}
          </div>
        )}
        <h1 className="fluid-hero-title font-bold">{d.headline}</h1>
        {d.subheadline && (
          <p className="mt-4 sm:mt-6 text-sm sm:text-base lg:text-lg text-slate-300 leading-relaxed max-w-2xl">
            {d.subheadline}
          </p>
        )}

        <div className="mt-6 sm:mt-8 flex flex-col sm:flex-row flex-wrap gap-3">
          {renderCtaLink(
            d.primaryCtaLabel,
            d.primaryCtaUrl,
            'w-full sm:w-auto justify-center px-6 py-3 rounded-xl text-sm font-semibold text-white inline-flex items-center gap-2 shadow-lg hover:opacity-90 transition',
            { backgroundColor: 'var(--accent-color)' }
          )}
          {d.secondaryCtaLabel &&
            (/^https?:\/\//i.test(d.secondaryCtaUrl || '') ? (
              <a
                href={d.secondaryCtaUrl}
                target="_blank"
                rel="noreferrer"
                className="w-full sm:w-auto text-center px-6 py-3 rounded-xl text-sm font-semibold border border-white/20 text-white hover:bg-white/10 transition"
              >
                {d.secondaryCtaLabel}
              </a>
            ) : (
              <Link
                to={d.secondaryCtaUrl || '/resume'}
                className="w-full sm:w-auto text-center px-6 py-3 rounded-xl text-sm font-semibold border border-white/20 text-white hover:bg-white/10 transition"
              >
                {d.secondaryCtaLabel}
              </Link>
            ))}
        </div>

        {Array.isArray(d.stats) && d.stats.length > 0 && (
          <div className="mt-8 sm:mt-10 pt-6 sm:pt-8 border-t border-white/10 grid grid-cols-2 sm:grid-cols-3 gap-4 sm:gap-6">
            {d.stats.map((st, idx) => (
              <div key={idx}>
                <div className="text-[11px] sm:text-xs uppercase tracking-wider text-slate-400">{st.label}</div>
                <div className="mt-1 text-base sm:text-lg font-bold text-white">{st.value}</div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default function HeroCarousel({ slides = [], config = {} }) {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchStartX = useRef(null);

  const count = slides.length;
  const autoplay = config.autoplay !== false;
  const pauseOnHover = config.pauseOnHover !== false;
  const showArrows = config.showArrows !== false;
  const showDots = config.showDots !== false;
  const intervalSeconds = Math.max(1, Number(config.intervalSeconds) || 5);

  useEffect(() => {
    if (active >= count && count > 0) setActive(0);
  }, [count, active]);

  useEffect(() => {
    if (count <= 1 || !autoplay || paused) return undefined;
    const timer = window.setInterval(() => {
      setActive((prev) => (prev + 1) % count);
    }, intervalSeconds * 1000);
    return () => window.clearInterval(timer);
  }, [count, autoplay, paused, intervalSeconds]);

  if (count === 0) return null;

  if (count === 1) {
    return (
      <section>
        <HeroSlideContent section={slides[0]} />
      </section>
    );
  }

  const goPrev = () => setActive((prev) => (prev - 1 + count) % count);
  const goNext = () => setActive((prev) => (prev + 1) % count);

  return (
    <section
      className="relative group"
      onMouseEnter={() => pauseOnHover && setPaused(true)}
      onMouseLeave={() => pauseOnHover && setPaused(false)}
      onTouchStart={(e) => {
        touchStartX.current = e.touches?.[0]?.clientX ?? null;
      }}
      onTouchEnd={(e) => {
        if (touchStartX.current === null) return;
        const delta = (e.changedTouches?.[0]?.clientX ?? touchStartX.current) - touchStartX.current;
        if (Math.abs(delta) > 45) {
          if (delta < 0) goNext();
          else goPrev();
        }
        touchStartX.current = null;
      }}
      aria-roledescription="carousel"
      aria-label="Featured Hero Slides"
    >
      <div className="overflow-hidden rounded-2xl sm:rounded-3xl">
        <div
          className="flex transition-transform duration-700 ease-out"
          style={{ transform: `translateX(-${active * 100}%)` }}
        >
          {slides.map((slide) => (
            <div key={slide.id} className="w-full shrink-0">
              <HeroSlideContent section={slide} />
            </div>
          ))}
        </div>
      </div>

      {showArrows && (
        <>
          <button
            type="button"
            onClick={goPrev}
            aria-label="Previous hero slide"
            className="hidden sm:flex absolute left-3 top-1/2 -translate-y-1/2 z-10 w-10 h-10 rounded-full bg-slate-950/60 hover:bg-slate-950/85 text-white border border-white/15 backdrop-blur-sm items-center justify-center opacity-0 group-hover:opacity-100 transition"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={goNext}
            aria-label="Next hero slide"
            className="hidden sm:flex absolute right-3 top-1/2 -translate-y-1/2 z-10 w-10 h-10 rounded-full bg-slate-950/60 hover:bg-slate-950/85 text-white border border-white/15 backdrop-blur-sm items-center justify-center opacity-0 group-hover:opacity-100 transition"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </>
      )}

      {showDots && (
        <div className="mt-4 flex items-center justify-center gap-2">
          {slides.map((slide, idx) => (
            <button
              key={slide.id || idx}
              type="button"
              onClick={() => setActive(idx)}
              aria-label={`Go to slide ${idx + 1}`}
              className={`h-2 rounded-full transition-all duration-300 ${
                idx === active ? 'w-8' : 'w-2 bg-slate-300 dark:bg-slate-700 hover:bg-slate-400'
              }`}
              style={idx === active ? { backgroundColor: 'var(--accent-color)' } : undefined}
            />
          ))}
          <span className="ml-2 text-[11px] font-mono text-slate-400">
            {active + 1}/{count}
          </span>
        </div>
      )}
    </section>
  );
}
