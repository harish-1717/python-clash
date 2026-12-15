import React from 'react';

/**
 * Displays Python Clash (primary) and DEXUS (organizer) logos cleanly
 * with preserved aspect ratios.
 */
export default function BrandLogos({
  size = 'md',
  showDivider = true,
  variant = 'dark',
}) {
  const sizes = {
    sm: {
      pc: 'h-8 w-auto rounded-md',
      dexus: 'h-6 w-auto',
      gap: 'gap-2.5',
    },
    md: {
      pc: 'h-12 w-auto rounded-xl',
      dexus: 'h-8 w-auto',
      gap: 'gap-4',
    },
    lg: {
      pc: 'h-20 sm:h-24 w-auto rounded-2xl',
      dexus: 'h-11 sm:h-12 w-auto',
      gap: 'gap-5',
    },
  };

  const s = sizes[size] || sizes.md;
  const isLight = variant === 'light';

  return (
    <div className={`inline-flex items-center ${s.gap} select-none`}>
      <img
        src="/assets/python-clash-logo.jpg"
        alt="Python Clash"
        className={`${s.pc} object-contain shrink-0 ${
          isLight
            ? 'border border-orange-200/80 shadow-sm bg-[#090C10]'
            : 'border border-white/10 bg-[#090C10]'
        }`}
      />
      {showDivider && (
        <span
          className={`h-6 w-px shrink-0 ${
            isLight ? 'bg-orange-200' : 'bg-white/15'
          }`}
        />
      )}
      <img
        src="/assets/dexus-logo.webp"
        alt="DEXUS"
        className={`${s.dexus} object-contain shrink-0`}
      />
    </div>
  );
}
