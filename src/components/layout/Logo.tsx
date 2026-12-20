interface LogoMarkProps {
  className?: string;
}

/**
 * Bespoke monogram: khối lắp ghép xoay vòng
 * quanh lõi cam #FF4A00 — "các mảnh prompt ghép quanh một ý chính".
 * Cùng hình với favicon `src/app/icon.svg`, ở đây bỏ nền để theo palette.
 */
export function LogoMark({ className = "h-8 w-8" }: LogoMarkProps) {
  return (
    <svg viewBox="12 12 39.9 39.9" aria-hidden className={className}>
      <g fill="currentColor">
        <rect x="12" y="12" width="29.1" height="7.5" rx="1" />
        <rect x="44.4" y="12" width="7.5" height="29.1" rx="1" />
        <rect x="12" y="22.8" width="7.5" height="29.1" rx="1" />
        <rect x="22.8" y="44.4" width="29.1" height="7.5" rx="1" />
        <rect x="22.8" y="22.8" width="7.5" height="18.3" rx="1" />
      </g>
      <rect x="33.6" y="22.8" width="7.5" height="18.3" rx="1" fill="#FF4A00" />
    </svg>
  );
}

export function Logo() {
  return (
    <span className="flex items-center gap-2.5">
      <LogoMark />
      <span className="flex flex-col leading-none">
        <span className="text-[18px] font-bold tracking-[-0.04em]">Prompting</span>
        <span className="mt-[3px] hidden font-mono text-[9.5px] uppercase tracking-[0.14em] text-muted sm:block">
          Promting promting
        </span>
      </span>
    </span>
  );
}
