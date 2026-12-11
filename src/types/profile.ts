export type SocialPlatform =
  | 'instagram'
  | 'tiktok'
  | 'youtube'
  | 'twitter'
  | 'linkedin'
  | 'github'
  | 'behance'
  | 'spotify'
  | 'twitch'
  | 'whatsapp'
  | 'telegram'
  | 'website'
  | 'email'
  | 'custom';

export type AccentTheme = 'cobalt' | 'ink' | 'crimson' | 'amber';

export interface SiteProfile {
  displayName: string;
  handle: string;
  roleTitle: string;
  location: string;
  bio: string;
  contactEmail: string;
  contactCtaLabel: string;
  linksSectionTitle: string;
  gallerySectionTitle: string;
  footerNote: string;
  avatarUrl: string;
  coverUrl: string;
  accentTheme: AccentTheme;
}

export interface SocialLink {
  id: string;
  platform: SocialPlatform;
  title: string;
  subtitle: string;
  url: string;
  featured: boolean;
  visible: boolean;
  order: number;
  ownerId?: string;
}

export interface GalleryItem {
  id: string;
  title: string;
  caption: string;
  imageUrl: string;
  linkUrl: string;
  visible: boolean;
  order: number;
  ownerId?: string;
}

export const PROFILE_LIMITS = {
  displayName: 80,
  handle: 60,
  roleTitle: 120,
  location: 80,
  bio: 600,
  contactEmail: 120,
  contactCtaLabel: 50,
  linksSectionTitle: 80,
  gallerySectionTitle: 80,
  footerNote: 140,
  imageUrl: 500,
} as const;

export const LINK_LIMITS = {
  title: 80,
  subtitle: 120,
  url: 500,
} as const;

export const GALLERY_LIMITS = {
  title: 80,
  caption: 200,
  imageUrl: 500,
  linkUrl: 500,
} as const;

export const STUDIO_IMAGE_PRESETS = [
  {
    id: 'avatar-studio',
    label: 'Retrato editorial en estudio',
    url: '/src/assets/images/profile_avatar_1796949238514.jpg',
    ratio: '1:1',
  },
  {
    id: 'cover-studio',
    label: 'Escritorio de arquitectura y luz',
    url: '/src/assets/images/profile_cover_1796949237087.jpg',
    ratio: '16:9',
  },
  {
    id: 'gallery-space',
    label: 'Galería minimalista en concreto',
    url: '/src/assets/images/showcase_editorial_one_1796949238531.jpg',
    ratio: '4:3',
  },
  {
    id: 'gallery-objects',
    label: 'Objetos táctiles de diseño',
    url: '/src/assets/images/showcase_editorial_two_1796949238903.jpg',
    ratio: '4:3',
  },
] as const;

export const DEFAULT_PROFILE: SiteProfile = {
  displayName: 'Valeria Soto',
  handle: '@valeriasoto',
  roleTitle: 'Directora de Arte y Fotografía Editorial',
  location: 'Madrid · Proyectos globales',
  bio: 'Exploro la intersección entre identidad visual, fotografía arquitectónica y narrativa digital. Aquí reúno mis canales activos, publicaciones recientes y proyectos seleccionados.',
  contactEmail: 'hola@valeriasoto.studio',
  contactCtaLabel: 'Escribir mensaje',
  linksSectionTitle: 'Redes y canales oficiales',
  gallerySectionTitle: 'Archivo visual destacado',
  footerNote: 'Valeria Soto · Portafolio y enlaces oficiales',
  avatarUrl: '/src/assets/images/profile_avatar_1796949238514.jpg',
  coverUrl: '/src/assets/images/profile_cover_1796949237087.jpg',
  accentTheme: 'cobalt',
};

export const DEFAULT_LINKS: SocialLink[] = [
  {
    id: 'demo-ig',
    platform: 'instagram',
    title: 'Instagram',
    subtitle: '@valeriasoto · Diario visual y sesiones editoriales',
    url: 'https://instagram.com',
    featured: true,
    visible: true,
    order: 0,
  },
  {
    id: 'demo-yt',
    platform: 'youtube',
    title: 'YouTube',
    subtitle: 'Ensayos de dirección de arte y detrás de cámara',
    url: 'https://youtube.com',
    featured: true,
    visible: true,
    order: 1,
  },
  {
    id: 'demo-be',
    platform: 'behance',
    title: 'Behance',
    subtitle: 'Monografías completas e identidad de marca',
    url: 'https://behance.net',
    featured: false,
    visible: true,
    order: 2,
  },
  {
    id: 'demo-li',
    platform: 'linkedin',
    title: 'LinkedIn',
    subtitle: 'Trayectoria, colaboraciones y prensa',
    url: 'https://linkedin.com',
    featured: false,
    visible: true,
    order: 3,
  },
  {
    id: 'demo-x',
    platform: 'twitter',
    title: 'X (Twitter)',
    subtitle: 'Notas breves sobre diseño y cultura visual',
    url: 'https://x.com',
    featured: false,
    visible: true,
    order: 4,
  },
  {
    id: 'demo-sp',
    platform: 'spotify',
    title: 'Spotify',
    subtitle: 'Selección sonora para sesiones de estudio',
    url: 'https://open.spotify.com',
    featured: false,
    visible: true,
    order: 5,
  },
];

export const DEFAULT_GALLERY: GalleryItem[] = [
  {
    id: 'demo-gal-1',
    title: 'Pabellón de Luz Natural',
    caption: 'Serie arquitectónica en hormigón y luz de mañana · Madrid, 2026',
    imageUrl: '/src/assets/images/showcase_editorial_one_1796949238531.jpg',
    linkUrl: 'https://behance.net',
    visible: true,
    order: 0,
  },
  {
    id: 'demo-gal-2',
    title: 'Materia y Proporción',
    caption: 'Dirección creativa para colección de objetos táctiles en aluminio y cerámica',
    imageUrl: '/src/assets/images/showcase_editorial_two_1796949238903.jpg',
    linkUrl: 'https://instagram.com',
    visible: true,
    order: 1,
  },
];
