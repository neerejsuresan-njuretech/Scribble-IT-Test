import React from 'react';
import { Hammer, Lock } from 'lucide-react';

interface WoodenCoverOverlayProps {
  active: boolean;
  title?: string;
  subtitle?: string;
  compact?: boolean;
  children: React.ReactNode;
}

const PLANK_STYLE: React.CSSProperties = {
  backgroundColor: '#7a4f2b',
  backgroundImage: [
    'repeating-linear-gradient(92deg, rgba(45,24,10,0.22) 0px, rgba(45,24,10,0.22) 2px, transparent 2px, transparent 14px)',
    'repeating-linear-gradient(180deg, rgba(255,214,170,0.08) 0px, rgba(255,214,170,0.08) 3px, rgba(35,18,8,0.18) 6px, transparent 11px)',
    'linear-gradient(180deg, #9c6a3e 0%, #7d502c 38%, #633c1e 85%, #4a2c15 100%)',
  ].join(', '),
  boxShadow:
    '0 14px 28px rgba(0,0,0,0.58), inset 0 2px 1px rgba(255,222,186,0.28), inset 0 -3px 6px rgba(24,12,4,0.55)',
};

const NAIL_CLASSES =
  'w-2.5 h-2.5 rounded-full bg-gradient-to-br from-neutral-300 via-neutral-500 to-neutral-800 border border-neutral-900 shadow-[inset_0_1px_1px_rgba(255,255,255,0.45),0_1px_2px_rgba(0,0,0,0.7)] shrink-0';

const Plank: React.FC<{ className?: string; style?: React.CSSProperties }> = ({
  className = '',
  style,
}) => (
  <div
    className={`absolute left-[-4%] right-[-4%] h-12 sm:h-14 border-y border-[#3d230f] flex items-center justify-between px-8 sm:px-14 pointer-events-none ${className}`}
    style={{ ...PLANK_STYLE, ...style }}
  >
    <div className="flex items-center gap-3">
      <span className={NAIL_CLASSES} />
      <span className="hidden sm:inline-block w-2 h-2 rounded-full bg-gradient-to-br from-neutral-400 to-neutral-800 border border-neutral-900 opacity-85" />
    </div>
    <div className="h-[1px] flex-1 mx-6 bg-[#3b220f]/35" />
    <div className="flex items-center gap-3">
      <span className="hidden sm:inline-block w-2 h-2 rounded-full bg-gradient-to-br from-neutral-400 to-neutral-800 border border-neutral-900 opacity-85" />
      <span className={NAIL_CLASSES} />
    </div>
  </div>
);

/**
 * Tactile wooden-plank crate cover that conceals SaaS plans & pricing
 * until Razorpay Payment Pages are connected.
 * Controlled globally by `SAAS_PLANS_HIDDEN_BEHIND_WOOD` in `src/data/saasPlans.ts`.
 */
export const WoodenCoverOverlay: React.FC<WoodenCoverOverlayProps> = ({
  active,
  title = 'Plans Sealed · Coming Soon',
  subtitle = 'Our Cloud SaaS plans and Razorpay Payment Pages are being finalized. Check back shortly for the big reveal.',
  compact = false,
  children,
}) => {
  if (!active) return <>{children}</>;

  return (
    <div className="relative rounded-2xl overflow-hidden border border-[#5a371c]/80 bg-[#1a110a]/90 shadow-2xl">
      {/* Concealed underlying plan cards (blurred & unclickable while boarded up) */}
      <div
        aria-hidden="true"
        className="select-none pointer-events-none filter blur-[12px] opacity-20 saturate-50 scale-[0.99] transition-all"
      >
        {children}
      </div>

      {/* Subtle warm dark crate backdrop */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[radial-gradient(circle_at_50%_40%,rgba(122,79,43,0.18),rgba(10,8,6,0.78))]"
      />

      {/* Nailed Wooden Planks */}
      <div aria-hidden="true" className="absolute inset-0 overflow-hidden pointer-events-none">
        {!compact && <Plank className="top-[14%] -rotate-[2.4deg]" />}
        <Plank className={compact ? 'top-[22%] -rotate-[3deg]' : 'top-[42%] rotate-[1.8deg]'} />
        <Plank className={compact ? 'bottom-[18%] rotate-[2.6deg]' : 'bottom-[16%] -rotate-[1.9deg]'} />
        {!compact && (
          <Plank
            className="top-[32%] rotate-[16deg] opacity-95"
            style={{ filter: 'brightness(0.88)' }}
          />
        )}
        {!compact && (
          <Plank
            className="bottom-[28%] -rotate-[14deg] opacity-95"
            style={{ filter: 'brightness(0.84)' }}
          />
        )}
      </div>

      {/* Center Stamped Timber Plaque */}
      <div className="absolute inset-0 flex items-center justify-center p-4 sm:p-8 z-10">
        <div
          className="relative max-w-md w-full rounded-xl border-2 border-[#472912] px-6 py-6 sm:px-8 sm:py-7 text-center space-y-3 shadow-[0_20px_50px_rgba(0,0,0,0.75)]"
          style={{
            backgroundColor: '#2d1c10',
            backgroundImage:
              'repeating-linear-gradient(90deg, rgba(255,214,170,0.04) 0px, rgba(255,214,170,0.04) 2px, transparent 2px, transparent 10px), linear-gradient(180deg, #3c2515 0%, #26170c 100%)',
          }}
        >
          {/* Corner brass nails on plaque */}
          <span className={`${NAIL_CLASSES} absolute top-3 left-3`} />
          <span className={`${NAIL_CLASSES} absolute top-3 right-3`} />
          <span className={`${NAIL_CLASSES} absolute bottom-3 left-3`} />
          <span className={`${NAIL_CLASSES} absolute bottom-3 right-3`} />

          <div className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-[#1a0f07] border border-[#b07d4f]/50 text-[#e6b980] shadow-inner mx-auto">
            <Lock className="w-5 h-5" />
          </div>

          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.2em] text-[#e6b980]">
              <Hammer className="w-3 h-3" />
              <span>Under Construction</span>
            </div>
            <h3 className="text-lg sm:text-xl font-display font-bold text-[#f7e7d3] tracking-tight">
              {title}
            </h3>
            <p className="text-xs sm:text-sm text-[#d2b79a] leading-relaxed">
              {subtitle}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
