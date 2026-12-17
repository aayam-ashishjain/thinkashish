import React, { useEffect, useRef } from 'react';
import { useSite } from '../../context/SiteContext';

export default function AdSlot({ slotKey, enabledOnPost = true, className = '' }) {
  const { site } = useSite();
  const pushed = useRef(false);
  const adsense = site?.adsense;
  const slotCfg = adsense?.slots?.[slotKey];

  const active = Boolean(enabledOnPost && adsense?.enabled && adsense?.publisherId && slotCfg?.enabled && slotCfg?.slotId);

  useEffect(() => {
    if (!active || pushed.current) return;
    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
      pushed.current = true;
    } catch {}
  }, [active]);

  if (!active) return null;

  return (
    <div className={`my-6 overflow-hidden text-center ${className}`}>
      <div className="text-[10px] uppercase tracking-widest text-slate-400 mb-1">Advertisement</div>
      <ins
        className="adsbygoogle"
        style={{ display: 'block' }}
        data-ad-client={adsense.publisherId}
        data-ad-slot={slotCfg.slotId}
        data-ad-format="auto"
        data-full-width-responsive="true"
      />
    </div>
  );
}
