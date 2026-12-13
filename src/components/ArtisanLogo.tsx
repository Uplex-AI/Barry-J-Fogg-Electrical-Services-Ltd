interface ArtisanLogoProps {
  variant?: 'light' | 'dark';
  compact?: boolean;
}

const LOGO_SRC = '/assets/barry-fogg-electrical/logo-bjf.jpg';

export function ArtisanLogo({ variant = 'light', compact = false }: ArtisanLogoProps) {
  const plate =
    variant === 'dark'
      ? 'bg-white rounded-lg p-1 shadow-sm ring-1 ring-slate-200'
      : 'rounded-lg ring-1 ring-slate-200 bg-white p-0.5';

  const size = compact ? 'h-8 w-8' : 'h-10 w-10 sm:h-11 sm:w-11';

  return (
    <span className={`inline-flex items-center gap-2 shrink-0 ${variant === 'dark' ? 'text-white' : 'text-[#1A2332]'}`}>
      <span className={`inline-flex items-center justify-center overflow-hidden ${plate}`}>
        <img src={LOGO_SRC} alt="" className={`${size} object-cover scale-[1.65]`} />
      </span>
      {!compact && (
        <span className="leading-none text-left">
          <span className="block font-display text-[0.95rem] sm:text-base font-semibold tracking-tight">Barry J Fogg</span>
          <span className="block mt-1 text-[0.62rem] uppercase tracking-[0.14em] opacity-80">Electrical</span>
        </span>
      )}
    </span>
  );
}
