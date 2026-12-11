import {
  Camera,
  Globe,
  Headphones,
  Link2,
  Mail,
  MessageCircle,
  Play,
  Send,
  Share2,
  Tv,
  Briefcase,
  Code2,
  Palette,
  Video,
} from 'lucide-react';
import { SocialPlatform } from '../types/profile';

export const PLATFORM_OPTIONS: {
  value: SocialPlatform;
  label: string;
  placeholderUrl: string;
}[] = [
  { value: 'instagram', label: 'Instagram', placeholderUrl: 'https://instagram.com/tuusuario' },
  { value: 'tiktok', label: 'TikTok', placeholderUrl: 'https://tiktok.com/@tuusuario' },
  { value: 'youtube', label: 'YouTube', placeholderUrl: 'https://youtube.com/@tucanal' },
  { value: 'twitter', label: 'X / Twitter', placeholderUrl: 'https://x.com/tuusuario' },
  { value: 'linkedin', label: 'LinkedIn', placeholderUrl: 'https://linkedin.com/in/tuusuario' },
  { value: 'github', label: 'GitHub', placeholderUrl: 'https://github.com/tuusuario' },
  { value: 'behance', label: 'Behance', placeholderUrl: 'https://behance.net/tuusuario' },
  { value: 'spotify', label: 'Spotify', placeholderUrl: 'https://open.spotify.com/artist/...' },
  { value: 'twitch', label: 'Twitch', placeholderUrl: 'https://twitch.tv/tucanal' },
  { value: 'whatsapp', label: 'WhatsApp', placeholderUrl: 'https://wa.me/34600000000' },
  { value: 'telegram', label: 'Telegram', placeholderUrl: 'https://t.me/tuusuario' },
  { value: 'website', label: 'Sitio Web', placeholderUrl: 'https://tudominio.com' },
  { value: 'email', label: 'Correo electrónico', placeholderUrl: 'mailto:hola@tudominio.com' },
  { value: 'custom', label: 'Enlace personalizado', placeholderUrl: 'https://...' },
];

export function getPlatformLabel(platform: SocialPlatform): string {
  return PLATFORM_OPTIONS.find((p) => p.value === platform)?.label ?? 'Enlace';
}

export function PlatformIcon({
  platform,
  className = 'w-5 h-5',
}: {
  platform: SocialPlatform;
  className?: string;
}) {
  switch (platform) {
    case 'instagram':
      return <Camera className={className} aria-hidden="true" />;
    case 'tiktok':
      return <Video className={className} aria-hidden="true" />;
    case 'youtube':
      return <Play className={className} aria-hidden="true" />;
    case 'twitter':
      return <Share2 className={className} aria-hidden="true" />;
    case 'linkedin':
      return <Briefcase className={className} aria-hidden="true" />;
    case 'github':
      return <Code2 className={className} aria-hidden="true" />;
    case 'behance':
      return <Palette className={className} aria-hidden="true" />;
    case 'spotify':
      return <Headphones className={className} aria-hidden="true" />;
    case 'twitch':
      return <Tv className={className} aria-hidden="true" />;
    case 'whatsapp':
      return <MessageCircle className={className} aria-hidden="true" />;
    case 'telegram':
      return <Send className={className} aria-hidden="true" />;
    case 'website':
      return <Globe className={className} aria-hidden="true" />;
    case 'email':
      return <Mail className={className} aria-hidden="true" />;
    default:
      return <Link2 className={className} aria-hidden="true" />;
  }
}
