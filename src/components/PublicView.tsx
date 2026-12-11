import { useEffect, useState } from 'react';
import { ArrowUpRight, Check, Copy, ExternalLink, Mail, X } from 'lucide-react';
import { resolveImageSrc } from '../lib/imageUtils';
import { GalleryItem, SiteProfile, SocialLink } from '../types/profile';
import { getPlatformLabel, PlatformIcon } from './PlatformIcon';
import { ResilientImage } from './ResilientImage';
import { ACCENT_THEME_MAP } from './TopBar';

interface PublicViewProps {
  profile: SiteProfile;
  links: SocialLink[];
  gallery: GalleryItem[];
  mediaCache: Record<string, string>;
  loading: boolean;
  onOpenAdmin: () => void;
  isAdmin: boolean;
}

export function PublicView({
  profile,
  links,
  gallery,
  mediaCache,
  loading,
  onOpenAdmin,
  isAdmin,
}: PublicViewProps) {
  const [filterMode, setFilterMode] = useState<'all' | 'featured'>('all');
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [lightboxItem, setLightboxItem] = useState<GalleryItem | null>(null);

  const accent = ACCENT_THEME_MAP[profile.accentTheme] ?? ACCENT_THEME_MAP.cobalt;
  const visibleLinks = links.filter((l) => l.visible);
  const featuredLinks = visibleLinks.filter((l) => l.featured);
  const displayedLinks = filterMode === 'featured' && featuredLinks.length > 0 ? featuredLinks : visibleLinks;
  const visibleGallery = gallery.filter((g) => g.visible);

  const avatarSrc = resolveImageSrc(profile.avatarUrl, mediaCache);
  const coverSrc = resolveImageSrc(profile.coverUrl, mediaCache);

  useEffect(() => {
    if (!lightboxItem) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxItem(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxItem]);

  const handleCopyShareUrl = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopiedUrl(true);
      window.setTimeout(() => setCopiedUrl(false), 2000);
    } catch {
      setCopiedUrl(false);
    }
  };

  if (loading) {
    return (
      <main className="max-w-6xl mx-auto px-4 sm:px-8 py-12 space-y-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          <div className="lg:col-span-6 space-y-4 py-4">
            <div className="h-4 w-44 bg-zinc-200 rounded animate-pulse" />
            <div className="h-12 w-3/4 bg-zinc-200 rounded animate-pulse" />
            <div className="h-20 w-full bg-zinc-200 rounded animate-pulse" />
          </div>
          <div className="lg:col-span-6 min-h-[320px] bg-zinc-200 rounded-2xl animate-pulse" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-24 bg-zinc-200 rounded-xl animate-pulse" />
          ))}
        </div>
      </main>
    );
  }

  return (
    <main className="max-w-6xl mx-auto px-4 sm:px-8 pt-8 sm:pt-12 pb-16">
      {/* Split Hero Section */}
      <section id="perfil" className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
        <div className="lg:col-span-6 flex flex-col justify-between py-2">
          <div>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs sm:text-sm text-zinc-500 mb-4">
              <span className="font-medium text-zinc-700">{profile.handle}</span>
              {profile.location && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{profile.location}</span>
                </>
              )}
            </div>

            <h1 className="font-display text-4xl sm:text-5xl font-semibold tracking-tight text-zinc-900 leading-[1.08] headline-balance mb-3">
              {profile.displayName}
            </h1>

            <p className={`text-base sm:text-lg font-medium mb-5 ${accent.textAccent}`}>
              {profile.roleTitle}
            </p>

            <p className="text-[15px] sm:text-base text-zinc-600 leading-relaxed max-w-xl mb-8">
              {profile.bio}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {profile.contactEmail ? (
              <a
                href={`mailto:${profile.contactEmail}`}
                className={`min-h-[44px] px-5 py-2.5 text-sm font-medium text-white rounded-lg inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 ${accent.primaryBg} ${accent.primaryHover} ${accent.ringFocus}`}
              >
                <Mail className="w-4 h-4" aria-hidden="true" />
                <span>{profile.contactCtaLabel || 'Escribir mensaje'}</span>
              </a>
            ) : (
              <a
                href="#enlaces"
                className={`min-h-[44px] px-5 py-2.5 text-sm font-medium text-white rounded-lg inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 ${accent.primaryBg} ${accent.primaryHover} ${accent.ringFocus}`}
              >
                <span>{profile.contactCtaLabel || 'Explorar enlaces'}</span>
              </a>
            )}

            <button
              type="button"
              onClick={handleCopyShareUrl}
              className={`min-h-[44px] px-5 py-2.5 text-sm font-medium text-zinc-800 bg-white border border-zinc-200 rounded-lg hover:border-zinc-300 hover:bg-zinc-50 inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${accent.ringFocus}`}
            >
              {copiedUrl ? (
                <>
                  <Check className="w-4 h-4 text-emerald-600" aria-hidden="true" />
                  <span>Enlace copiado</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4 text-zinc-500" aria-hidden="true" />
                  <span>Compartir perfil</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Visual Showcase Frame: Cover + Anchored Portrait Avatar */}
        <div className="lg:col-span-6">
          <div className="relative w-full h-full min-h-[260px] sm:min-h-[340px] lg:min-h-[380px] rounded-2xl overflow-hidden border border-zinc-200 bg-zinc-100">
            <ResilientImage
              src={coverSrc}
              alt={`Portada de ${profile.displayName}`}
              fallbackLabel={profile.displayName}
              className="w-full h-full object-cover"
            />
            <div
              className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/10 to-transparent pointer-events-none"
              aria-hidden="true"
            />
            <div className="absolute bottom-4 left-4 right-4 flex items-end gap-4">
              <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl overflow-hidden border-2 border-white shadow-lg bg-zinc-100 shrink-0">
                <ResilientImage
                  src={avatarSrc}
                  alt={`Foto de perfil de ${profile.displayName}`}
                  fallbackLabel={profile.displayName}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="pb-1 text-white min-w-0">
                <p className="font-display text-lg font-semibold leading-tight truncate">
                  {profile.displayName}
                </p>
                <p className="text-xs sm:text-sm text-white/85 truncate">{profile.handle}</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Full-Width Key Summary Row */}
      <section
        aria-label="Resumen de perfil"
        className="mt-10 sm:mt-12 border-y border-zinc-200 py-5 grid grid-cols-1 sm:grid-cols-3 gap-6 sm:gap-8"
      >
        <div>
          <p className="text-xs text-zinc-500 mb-1">Canales activos</p>
          <p className="font-display text-xl font-semibold text-zinc-900 tabular-nums">
            {visibleLinks.length} {visibleLinks.length === 1 ? 'enlace' : 'enlaces'}
          </p>
        </div>
        <div>
          <p className="text-xs text-zinc-500 mb-1">Archivo visual</p>
          <p className="font-display text-xl font-semibold text-zinc-900 tabular-nums">
            {visibleGallery.length} {visibleGallery.length === 1 ? 'pieza' : 'piezas'}
          </p>
        </div>
        <div>
          <p className="text-xs text-zinc-500 mb-1">Contacto directo</p>
          <p className="text-sm sm:text-base font-medium text-zinc-900 truncate">
            {profile.contactEmail || 'Disponible vía redes'}
          </p>
        </div>
      </section>

      {/* Social Links Section */}
      <section id="enlaces" className="mt-14 sm:mt-16">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-zinc-900 headline-balance">
              {profile.linksSectionTitle || 'Redes y canales oficiales'}
            </h2>
            <p className="text-sm text-zinc-500 mt-1">
              Selecciona cualquier plataforma para visitar el perfil oficial.
            </p>
          </div>

          {featuredLinks.length > 0 && featuredLinks.length < visibleLinks.length && (
            <div
              role="tablist"
              aria-label="Filtrar enlaces"
              className="inline-flex items-center gap-1 p-1 bg-zinc-100 rounded-lg self-start sm:self-auto"
            >
              <button
                type="button"
                role="tab"
                aria-selected={filterMode === 'all'}
                onClick={() => setFilterMode('all')}
                className={`min-h-[36px] px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  filterMode === 'all'
                    ? 'bg-white text-zinc-900 shadow-xs'
                    : 'text-zinc-600 hover:text-zinc-900'
                }`}
              >
                Todos ({visibleLinks.length})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={filterMode === 'featured'}
                onClick={() => setFilterMode('featured')}
                className={`min-h-[36px] px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  filterMode === 'featured'
                    ? 'bg-white text-zinc-900 shadow-xs'
                    : 'text-zinc-600 hover:text-zinc-900'
                }`}
              >
                Destacados ({featuredLinks.length})
              </button>
            </div>
          )}
        </div>

        {displayedLinks.length === 0 ? (
          <div className="bg-white border border-zinc-200 rounded-2xl p-10 text-center">
            <p className="text-sm text-zinc-600">
              No hay enlaces públicos publicados en este momento.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {displayedLinks.map((link) => (
              <a
                key={link.id}
                href={link.url}
                target="_blank"
                rel="noopener noreferrer"
                className={`group flex items-center justify-between gap-4 p-5 bg-white border border-zinc-200 rounded-xl hover:border-zinc-300 hover:shadow-xs transition-all duration-150 ${accent.ringFocus}`}
              >
                <div className="flex items-center gap-4 min-w-0">
                  <div className="w-12 h-12 rounded-xl bg-zinc-100 border border-zinc-200/70 flex items-center justify-center text-zinc-800 shrink-0 group-hover:bg-zinc-900 group-hover:text-white transition-colors duration-150">
                    <PlatformIcon platform={link.platform} className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="font-display text-base font-semibold text-zinc-900 truncate">
                        {link.title}
                      </h3>
                      {link.featured && (
                        <span className={`text-xs font-medium shrink-0 ${accent.textAccent}`}>
                          · Destacado
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-zinc-500 truncate mt-0.5">
                      {link.subtitle || getPlatformLabel(link.platform)}
                    </p>
                  </div>
                </div>

                <div className="w-9 h-9 rounded-lg flex items-center justify-center text-zinc-400 group-hover:text-zinc-900 shrink-0 transition-colors">
                  <ArrowUpRight
                    className="w-5 h-5 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform duration-150"
                    aria-hidden="true"
                  />
                </div>
              </a>
            ))}
          </div>
        )}
      </section>

      {/* Featured Visual Gallery */}
      {visibleGallery.length > 0 && (
        <section id="galeria" className="mt-16 sm:mt-20">
          <div className="mb-6">
            <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-zinc-900 headline-balance">
              {profile.gallerySectionTitle || 'Archivo visual destacado'}
            </h2>
            <p className="text-sm text-zinc-500 mt-1">
              Haz clic en cualquier imagen para verla en detalle.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {visibleGallery.map((item) => {
              const src = resolveImageSrc(item.imageUrl, mediaCache);
              return (
                <article
                  key={item.id}
                  className="group bg-white border border-zinc-200 rounded-2xl overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => setLightboxItem(item)}
                    className={`w-full text-left block cursor-pointer ${accent.ringFocus}`}
                  >
                    <div className="aspect-[4/3] w-full overflow-hidden bg-zinc-100">
                      <ResilientImage
                        src={src}
                        alt={item.title}
                        fallbackLabel={item.title}
                        className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-200"
                      />
                    </div>
                    <div className="p-5">
                      <h3 className="font-display text-lg font-semibold text-zinc-900">
                        {item.title}
                      </h3>
                      {item.caption && (
                        <p className="text-sm text-zinc-500 mt-1 leading-relaxed">
                          {item.caption}
                        </p>
                      )}
                    </div>
                  </button>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* Contact & Quiet Footer */}
      <section
        id="contacto"
        className="mt-16 sm:mt-20 bg-white border border-zinc-200 rounded-2xl p-6 sm:p-10 flex flex-col md:flex-row md:items-center justify-between gap-6"
      >
        <div className="max-w-xl">
          <h2 className="font-display text-2xl font-semibold text-zinc-900 headline-balance">
            Contacto y colaboraciones
          </h2>
          <p className="text-sm sm:text-base text-zinc-600 mt-2 leading-relaxed">
            {profile.contactEmail
              ? `Para consultas directas, prensa o proyectos puedes escribir a ${profile.contactEmail}.`
              : 'Conecta directamente a través de cualquiera de los enlaces publicados arriba.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          {profile.contactEmail && (
            <a
              href={`mailto:${profile.contactEmail}`}
              className={`min-h-[44px] px-5 py-2.5 text-sm font-medium text-white rounded-lg inline-flex items-center gap-2 transition-colors whitespace-nowrap ${accent.primaryBg} ${accent.primaryHover} ${accent.ringFocus}`}
            >
              <Mail className="w-4 h-4" aria-hidden="true" />
              <span>{profile.contactCtaLabel || 'Escribir mensaje'}</span>
            </a>
          )}
        </div>
      </section>

      <footer className="mt-14 pt-8 border-t border-zinc-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-zinc-500">
        <p>{profile.footerNote || `${profile.displayName} · Enlaces oficiales`}</p>
        <button
          type="button"
          onClick={onOpenAdmin}
          className="text-zinc-500 hover:text-zinc-900 underline underline-offset-4 transition-colors cursor-pointer"
        >
          {isAdmin ? 'Ir al panel de edición' : 'Acceso de administración'}
        </button>
      </footer>

      {/* Lightbox Modal for Gallery */}
      {lightboxItem && (
        <div
          className="fixed inset-0 z-50 bg-zinc-950/85 backdrop-blur-xs flex items-center justify-center p-4 sm:p-8"
          role="dialog"
          aria-modal="true"
          aria-label={lightboxItem.title}
          onClick={() => setLightboxItem(null)}
        >
          <div
            className="bg-white rounded-2xl overflow-hidden max-w-3xl w-full shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative aspect-[4/3] w-full bg-zinc-100">
              <ResilientImage
                src={resolveImageSrc(lightboxItem.imageUrl, mediaCache)}
                alt={lightboxItem.title}
                fallbackLabel={lightboxItem.title}
                className="w-full h-full object-cover"
              />
              <button
                type="button"
                onClick={() => setLightboxItem(null)}
                aria-label="Cerrar imagen"
                className="absolute top-3 right-3 w-10 h-10 rounded-full bg-zinc-950/75 text-white hover:bg-zinc-950 flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="font-display text-xl font-semibold text-zinc-900">
                  {lightboxItem.title}
                </h3>
                {lightboxItem.caption && (
                  <p className="text-sm text-zinc-600 mt-1">{lightboxItem.caption}</p>
                )}
              </div>
              {lightboxItem.linkUrl && (
                <a
                  href={lightboxItem.linkUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`min-h-[40px] px-4 py-2 text-sm font-medium text-white rounded-lg inline-flex items-center gap-2 shrink-0 whitespace-nowrap ${accent.primaryBg} ${accent.primaryHover}`}
                >
                  <span>Abrir enlace</span>
                  <ExternalLink className="w-4 h-4" aria-hidden="true" />
                </a>
              )}
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
