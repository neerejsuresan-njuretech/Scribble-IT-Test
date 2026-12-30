import React, { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';

// An ad space for the public pages of the official website. Nothing is drawn anywhere else: not in the desktop apps,
// not on a copy hosted by somebody else, and not inside the portals. When Google has no ad, the space closes.
const CLIENT = 'ca-pub-4218246922780517';
const UNITS = {
  page: { adSlot: '9256288193', fullWidthResponsive: 'false' },
  article: { adSlot: '4705834941', adFormat: 'fluid', adLayout: 'in-article' },
  // The first number of each pair is for phones: three rows of one, then one row of four on wide screens.
  grid: { adSlot: '6658667133', adFormat: 'autorelaxed', matchedContentUiType: 'image_sidebyside,image_stacked', matchedContentRowsNum: '3,1', matchedContentColumnsNum: '1,4' },
};

const Unit: React.FC<{ kind: keyof typeof UNITS }> = ({ kind }) => {
  const box = useRef<HTMLElement>(null);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (window.location.hostname === 'scribbleit.njuregroup.in' && window.top === window.self && 'IntersectionObserver' in window) setOpen(true);
  }, []);
  useEffect(() => {
    const holder = box.current?.querySelector('div');
    if (!open || !box.current || !holder) return undefined;
    let timer = 0;
    let filled: MutationObserver | undefined;
    const near = new IntersectionObserver((list) => {
      if (!list.some((x) => x.isIntersecting)) return;
      near.disconnect();
      const ins = document.createElement('ins');
      ins.className = 'adsbygoogle';
      ins.style.cssText = `display:block;width:100%;text-align:center;color-scheme:light;${kind === 'page' ? `height:${window.innerWidth < 760 ? 280 : 250}px` : 'min-height:250px'}`;
      Object.assign(ins.dataset, { adClient: CLIENT, ...UNITS[kind] });
      holder.replaceChildren(ins);
      filled = new MutationObserver(() => { if (ins.dataset.adStatus === 'unfilled') setOpen(false); });
      filled.observe(ins, { attributes: true });
      timer = window.setTimeout(() => { if (!ins.dataset.adStatus && !ins.firstElementChild) setOpen(false); }, 8000);
      try {
        const w = window as unknown as { adsbygoogle?: unknown[] };
        (w.adsbygoogle = w.adsbygoogle || []).push({});
      } catch { setOpen(false); }
    }, { rootMargin: '200px' });
    near.observe(box.current);
    return () => { near.disconnect(); filled?.disconnect(); window.clearTimeout(timer); };
  }, [open, kind]);
  if (!open) return null;
  return (
    <aside ref={box} aria-label="Advertisement" className="max-w-[1200px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <p className="text-xs text-neutral-400 mb-1">Advertisement</p>
      <div style={{ minHeight: 250 }} />
    </aside>
  );
};

// A new page gets a new space.
export const AdSpace: React.FC<{ kind?: keyof typeof UNITS }> = ({ kind = 'page' }) => <Unit key={useLocation().pathname + kind} kind={kind} />;
