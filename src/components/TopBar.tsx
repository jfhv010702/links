import { AccentTheme } from '../types/profile';

export const ACCENT_THEME_MAP: Record<
  AccentTheme,
  {
    name: string;
    primaryBg: string;
    primaryHover: string;
    textAccent: string;
    ringFocus: string;
    subtleSurface: string;
    swatch: string;
  }
> = {
  cobalt: {
    name: 'Azul Cobalto',
    primaryBg: 'bg-[#2563EB]',
    primaryHover: 'hover:bg-[#1D4ED8]',
    textAccent: 'text-[#2563EB]',
    ringFocus: 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] focus-visible:ring-offset-2',
    subtleSurface: 'bg-[#2563EB]/8 text-[#1D4ED8]',
    swatch: '#2563EB',
  },
  ink: {
    name: 'Tinta Grafito',
    primaryBg: 'bg-[#111315]',
    primaryHover: 'hover:bg-[#27272A]',
    textAccent: 'text-[#111315]',
    ringFocus: 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111315] focus-visible:ring-offset-2',
    subtleSurface: 'bg-zinc-900/8 text-zinc-900',
    swatch: '#111315',
  },
  crimson: {
    name: 'Carmesí Editorial',
    primaryBg: 'bg-[#E11D48]',
    primaryHover: 'hover:bg-[#BE123C]',
    textAccent: 'text-[#E11D48]',
    ringFocus: 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D48] focus-visible:ring-offset-2',
    subtleSurface: 'bg-[#E11D48]/8 text-[#BE123C]',
    swatch: '#E11D48',
  },
  amber: {
    name: 'Ámbar Estudio',
    primaryBg: 'bg-[#B45309]',
    primaryHover: 'hover:bg-[#92400E]',
    textAccent: 'text-[#B45309]',
    ringFocus: 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B45309] focus-visible:ring-offset-2',
    subtleSurface: 'bg-[#B45309]/10 text-[#92400E]',
    swatch: '#B45309',
  },
};

interface TopBarProps {
  brandName: string;
  accentTheme: AccentTheme;
  viewMode: 'public' | 'admin';
  isAdmin: boolean;
  onSwitchToPublic: () => void;
  onOpenAdmin: () => void;
}

export function TopBar({
  brandName,
  accentTheme,
  viewMode,
  isAdmin,
  onSwitchToPublic,
  onOpenAdmin,
}: TopBarProps) {
  const accent = ACCENT_THEME_MAP[accentTheme] ?? ACCENT_THEME_MAP.cobalt;

  return (
    <header className="sticky top-0 z-30 bg-[#FAFAFA]/92 backdrop-blur-md border-b border-zinc-200/80">
      <div className="max-w-6xl mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line brand wordmark */}
        <a
          href="#perfil"
          onClick={(e) => {
            if (viewMode === 'admin') {
              e.preventDefault();
              onSwitchToPublic();
            }
          }}
          className="font-display text-lg font-semibold tracking-tight text-zinc-900 whitespace-nowrap shrink-0 max-w-[180px] sm:max-w-[260px] truncate"
        >
          {brandName}
        </a>

        {/* Zone 2: Clean single-line navigation links */}
        {viewMode === 'public' ? (
          <nav
            aria-label="Navegación principal"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-zinc-600"
          >
            <a
              href="#perfil"
              className="hover:text-zinc-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Perfil
            </a>
            <a
              href="#enlaces"
              className="hover:text-zinc-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Enlaces
            </a>
            <a
              href="#galeria"
              className="hover:text-zinc-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Galería
            </a>
            <a
              href="#contacto"
              className="hover:text-zinc-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Contacto
            </a>
          </nav>
        ) : (
          <nav
            aria-label="Navegación de edición"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-zinc-600"
          >
            <span className="text-zinc-900 whitespace-nowrap shrink-0">Panel de edición</span>
          </nav>
        )}

        {/* Zone 3: Single primary action button */}
        <div className="flex items-center shrink-0">
          {viewMode === 'admin' ? (
            <button
              type="button"
              onClick={onSwitchToPublic}
              className={`min-h-[40px] px-4 py-2 text-xs sm:text-sm font-medium text-white rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${accent.primaryBg} ${accent.primaryHover} ${accent.ringFocus}`}
            >
              Vista pública
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenAdmin}
              className={`min-h-[40px] px-4 py-2 text-xs sm:text-sm font-medium text-white rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isAdmin
                  ? `${accent.primaryBg} ${accent.primaryHover}`
                  : 'bg-zinc-900 hover:bg-zinc-800'
              } ${accent.ringFocus}`}
            >
              {isAdmin ? 'Editar página' : 'Administrar'}
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
