import { ChangeEvent, FormEvent, useEffect, useState } from 'react';
import { User } from 'firebase/auth';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Eye,
  EyeOff,
  Image as ImageIcon,
  LogOut,
  Pencil,
  Plus,
  Star,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  compressImageFile,
  isValidImageInput,
  normalizeWebUrl,
  resolveImageSrc,
} from '../lib/imageUtils';
import {
  createGalleryItem,
  createSocialLink,
  deleteGalleryItem,
  deleteSocialLink,
  reorderSocialLinks,
  saveSiteProfile,
  seedStarterTemplate,
  updateGalleryItem,
  updateSocialLink,
  uploadSiteMedia,
} from '../services/profileService';
import {
  AccentTheme,
  DEFAULT_GALLERY,
  DEFAULT_LINKS,
  GALLERY_LIMITS,
  GalleryItem,
  LINK_LIMITS,
  PROFILE_LIMITS,
  STUDIO_IMAGE_PRESETS,
  SiteProfile,
  SocialLink,
  SocialPlatform,
} from '../types/profile';
import { getPlatformLabel, PLATFORM_OPTIONS, PlatformIcon } from './PlatformIcon';
import { ResilientImage } from './ResilientImage';
import { ACCENT_THEME_MAP } from './TopBar';

interface AdminEditorProps {
  user: User;
  profile: SiteProfile;
  links: SocialLink[];
  gallery: GalleryItem[];
  mediaCache: Record<string, string>;
  hasPersistedProfile: boolean;
  hasPersistedLinks: boolean;
  onRefresh: () => Promise<void>;
  onSignOut: () => void;
  onSwitchToPublic: () => void;
}

type EditorTab = 'texts' | 'images' | 'links';

export function AdminEditor({
  user,
  profile,
  links,
  gallery,
  mediaCache,
  hasPersistedProfile,
  hasPersistedLinks,
  onRefresh,
  onSignOut,
  onSwitchToPublic,
}: AdminEditorProps) {
  const [activeTab, setActiveTab] = useState<EditorTab>('links');
  const [draftProfile, setDraftProfile] = useState<SiteProfile>(profile);
  const [savingProfile, setSavingProfile] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null
  );

  // Image URL inputs
  const [avatarUrlInput, setAvatarUrlInput] = useState(profile.avatarUrl);
  const [coverUrlInput, setCoverUrlInput] = useState(profile.coverUrl);
  const [uploadingSlot, setUploadingSlot] = useState<string | null>(null);

  // Link creation / editing state
  const [showLinkForm, setShowLinkForm] = useState(false);
  const [editingLinkId, setEditingLinkId] = useState<string | null>(null);
  const [linkPlatform, setLinkPlatform] = useState<SocialPlatform>('instagram');
  const [linkTitle, setLinkTitle] = useState('');
  const [linkSubtitle, setLinkSubtitle] = useState('');
  const [linkUrl, setLinkUrl] = useState('');
  const [linkFeatured, setLinkFeatured] = useState(false);
  const [linkVisible, setLinkVisible] = useState(true);
  const [savingLink, setSavingLink] = useState(false);

  // Gallery creation / editing state
  const [showGalleryForm, setShowGalleryForm] = useState(false);
  const [editingGalleryId, setEditingGalleryId] = useState<string | null>(null);
  const [galTitle, setGalTitle] = useState('');
  const [galCaption, setGalCaption] = useState('');
  const [galImageUrl, setGalImageUrl] = useState<string>(STUDIO_IMAGE_PRESETS[2].url);
  const [galLinkUrl, setGalLinkUrl] = useState('');
  const [galVisible, setGalVisible] = useState(true);
  const [savingGallery, setSavingGallery] = useState(false);

  const [seeding, setSeeding] = useState(false);

  useEffect(() => {
    setDraftProfile(profile);
    setAvatarUrlInput(profile.avatarUrl);
    setCoverUrlInput(profile.coverUrl);
  }, [profile]);

  const showStatus = (type: 'ok' | 'err', text: string) => {
    setStatusMessage({ type, text });
    window.setTimeout(() => {
      setStatusMessage((prev) => (prev?.text === text ? null : prev));
    }, 4000);
  };

  const ensurePersistedLinksFirst = async () => {
    if (!hasPersistedLinks && links.some((l) => l.id.startsWith('demo-'))) {
      await seedStarterTemplate(draftProfile, DEFAULT_LINKS, DEFAULT_GALLERY, user.uid);
    }
  };

  const handleSaveTexts = async (e: FormEvent) => {
    e.preventDefault();
    if (!draftProfile.displayName.trim() || !draftProfile.handle.trim() || !draftProfile.roleTitle.trim()) {
      showStatus('err', 'El nombre, usuario (@handle) y titular son obligatorios.');
      return;
    }
    setSavingProfile(true);
    try {
      await saveSiteProfile(draftProfile, user.uid);
      await onRefresh();
      showStatus('ok', 'Textos y apariencia guardados y publicados.');
    } catch (err) {
      showStatus('err', err instanceof Error ? err.message : 'No se pudieron guardar los textos.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSeedStarter = async () => {
    setSeeding(true);
    try {
      await seedStarterTemplate(draftProfile, DEFAULT_LINKS, DEFAULT_GALLERY, user.uid);
      await onRefresh();
      showStatus('ok', 'Plantilla inicial guardada en tu base de datos.');
    } catch (err) {
      showStatus('err', err instanceof Error ? err.message : 'Error al guardar la plantilla.');
    } finally {
      setSeeding(false);
    }
  };

  const handleUploadImageSlot = async (
    slot: 'avatar' | 'cover',
    e: ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadingSlot(slot);
    try {
      const { dataUrl, mimeType } = await compressImageFile(file, slot === 'avatar' ? 512 : 1280);
      await uploadSiteMedia(slot, dataUrl, mimeType, user.uid);
      const nextRef = `media:${slot}`;
      const updated = {
        ...draftProfile,
        [slot === 'avatar' ? 'avatarUrl' : 'coverUrl']: nextRef,
      };
      setDraftProfile(updated);
      await saveSiteProfile(updated, user.uid);
      await onRefresh();
      showStatus(
        'ok',
        slot === 'avatar' ? 'Foto de perfil actualizada.' : 'Imagen de portada actualizada.'
      );
    } catch (err) {
      showStatus('err', err instanceof Error ? err.message : 'No se pudo subir la imagen.');
    } finally {
      setUploadingSlot(null);
    }
  };

  const handleApplyImageUrl = async (slot: 'avatar' | 'cover', rawUrl: string) => {
    const cleaned = rawUrl.trim();
    if (!isValidImageInput(cleaned)) {
      showStatus('err', 'Ingresa una URL válida que empiece por https:// o elige una foto del estudio.');
      return;
    }
    setUploadingSlot(slot);
    try {
      const updated = {
        ...draftProfile,
        [slot === 'avatar' ? 'avatarUrl' : 'coverUrl']: cleaned,
      };
      setDraftProfile(updated);
      await saveSiteProfile(updated, user.uid);
      await onRefresh();
      showStatus(
        'ok',
        slot === 'avatar' ? 'Foto de perfil actualizada.' : 'Imagen de portada actualizada.'
      );
    } catch (err) {
      showStatus('err', err instanceof Error ? err.message : 'No se pudo actualizar la imagen.');
    } finally {
      setUploadingSlot(null);
    }
  };

  const openNewLinkForm = () => {
    setEditingLinkId(null);
    setLinkPlatform('instagram');
    setLinkTitle('Instagram');
    setLinkSubtitle('');
    setLinkUrl('');
    setLinkFeatured(false);
    setLinkVisible(true);
    setShowLinkForm(true);
  };

  const openEditLinkForm = (link: SocialLink) => {
    setEditingLinkId(link.id);
    setLinkPlatform(link.platform);
    setLinkTitle(link.title);
    setLinkSubtitle(link.subtitle);
    setLinkUrl(link.url);
    setLinkFeatured(link.featured);
    setLinkVisible(link.visible);
    setShowLinkForm(true);
  };

  const handleSaveLink = async (e: FormEvent) => {
    e.preventDefault();
    const normalizedUrl = normalizeWebUrl(linkUrl);
    if (!linkTitle.trim() || !normalizedUrl) {
      showStatus('err', 'Completa el título y una URL válida para el enlace.');
      return;
    }
    setSavingLink(true);
    try {
      if (!hasPersistedLinks && editingLinkId?.startsWith('demo-')) {
        // Persist edited demo item as a fresh real link + profile if first time
        await saveSiteProfile(draftProfile, user.uid);
        await createSocialLink(
          {
            platform: linkPlatform,
            title: linkTitle,
            subtitle: linkSubtitle,
            url: normalizedUrl,
            featured: linkFeatured,
            visible: linkVisible,
            order: links.length,
          },
          user.uid
        );
      } else if (editingLinkId) {
        const existing = links.find((l) => l.id === editingLinkId);
        await updateSocialLink(editingLinkId, {
          platform: linkPlatform,
          title: linkTitle,
          subtitle: linkSubtitle,
          url: normalizedUrl,
          featured: linkFeatured,
          visible: linkVisible,
          order: existing?.order ?? 0,
        });
      } else {
        if (!hasPersistedProfile) {
          await saveSiteProfile(draftProfile, user.uid);
        }
        await createSocialLink(
          {
            platform: linkPlatform,
            title: linkTitle,
            subtitle: linkSubtitle,
            url: normalizedUrl,
            featured: linkFeatured,
            visible: linkVisible,
            order: links.length,
          },
          user.uid
        );
      }
      setShowLinkForm(false);
      await onRefresh();
      showStatus('ok', editingLinkId ? 'Enlace actualizado.' : 'Nuevo enlace publicado.');
    } catch (err) {
      showStatus('err', err instanceof Error ? err.message : 'Error al guardar el enlace.');
    } finally {
      setSavingLink(false);
    }
  };

  const handleToggleLinkProp = async (
    link: SocialLink,
    prop: 'visible' | 'featured'
  ) => {
    try {
      if (link.id.startsWith('demo-')) {
        await ensurePersistedLinksFirst();
        await onRefresh();
        showStatus('ok', 'Plantilla inicial activada. Vuelve a pulsar para ajustar este enlace.');
        return;
      }
      await updateSocialLink(link.id, {
        platform: link.platform,
        title: link.title,
        subtitle: link.subtitle,
        url: link.url,
        featured: prop === 'featured' ? !link.featured : link.featured,
        visible: prop === 'visible' ? !link.visible : link.visible,
        order: link.order,
      });
      await onRefresh();
    } catch (err) {
      showStatus('err', err instanceof Error ? err.message : 'No se pudo actualizar el enlace.');
    }
  };

  const handleMoveLink = async (index: number, direction: -1 | 1) => {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= links.length) return;
    if (links.some((l) => l.id.startsWith('demo-'))) {
      await ensurePersistedLinksFirst();
      await onRefresh();
      return;
    }
    const copy = [...links];
    const [moved] = copy.splice(index, 1);
    copy.splice(targetIdx, 0, moved);
    try {
      await reorderSocialLinks(copy);
      await onRefresh();
    } catch (err) {
      showStatus('err', err instanceof Error ? err.message : 'No se pudo reordenar.');
    }
  };

  const handleDeleteLink = async (link: SocialLink) => {
    if (link.id.startsWith('demo-')) {
      showStatus('err', 'Importa la plantilla primero o crea enlaces propios para administrarlos.');
      return;
    }
    try {
      await deleteSocialLink(link.id);
      await onRefresh();
      showStatus('ok', 'Enlace eliminado.');
    } catch (err) {
      showStatus('err', err instanceof Error ? err.message : 'Error al eliminar enlace.');
    }
  };

  const openNewGalleryForm = () => {
    setEditingGalleryId(null);
    setGalTitle('');
    setGalCaption('');
    setGalImageUrl(STUDIO_IMAGE_PRESETS[2].url);
    setGalLinkUrl('');
    setGalVisible(true);
    setShowGalleryForm(true);
  };

  const openEditGalleryForm = (item: GalleryItem) => {
    setEditingGalleryId(item.id);
    setGalTitle(item.title);
    setGalCaption(item.caption);
    setGalImageUrl(item.imageUrl);
    setGalLinkUrl(item.linkUrl);
    setGalVisible(item.visible);
    setShowGalleryForm(true);
  };

  const handleUploadGalleryImage = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const slotId = editingGalleryId ? `gallery_${editingGalleryId}` : `gallery_${Date.now()}`;
    setUploadingSlot('gallery_form');
    try {
      const { dataUrl, mimeType } = await compressImageFile(file, 1200);
      await uploadSiteMedia(slotId, dataUrl, mimeType, user.uid);
      setGalImageUrl(`media:${slotId}`);
      showStatus('ok', 'Imagen procesada. Guarda la tarjeta para aplicarla.');
    } catch (err) {
      showStatus('err', err instanceof Error ? err.message : 'Error al subir la imagen.');
    } finally {
      setUploadingSlot(null);
    }
  };

  const handleSaveGalleryItem = async (e: FormEvent) => {
    e.preventDefault();
    if (!galTitle.trim() || !isValidImageInput(galImageUrl)) {
      showStatus('err', 'Ingresa un título y una imagen válida.');
      return;
    }
    const cleanLink = galLinkUrl.trim() ? normalizeWebUrl(galLinkUrl) : '';
    setSavingGallery(true);
    try {
      if (editingGalleryId && !editingGalleryId.startsWith('demo-')) {
        const existing = gallery.find((g) => g.id === editingGalleryId);
        await updateGalleryItem(editingGalleryId, {
          title: galTitle,
          caption: galCaption,
          imageUrl: galImageUrl.trim(),
          linkUrl: cleanLink,
          visible: galVisible,
          order: existing?.order ?? 0,
        });
      } else {
        if (!hasPersistedProfile) {
          await saveSiteProfile(draftProfile, user.uid);
        }
        await createGalleryItem(
          {
            title: galTitle,
            caption: galCaption,
            imageUrl: galImageUrl.trim(),
            linkUrl: cleanLink,
            visible: galVisible,
            order: gallery.length,
          },
          user.uid
        );
      }
      setShowGalleryForm(false);
      await onRefresh();
      showStatus('ok', 'Tarjeta visual guardada.');
    } catch (err) {
      showStatus('err', err instanceof Error ? err.message : 'No se pudo guardar la tarjeta.');
    } finally {
      setSavingGallery(false);
    }
  };

  const handleDeleteGalleryItem = async (item: GalleryItem) => {
    if (item.id.startsWith('demo-')) {
      showStatus('err', 'Importa la plantilla inicial primero para gestionar tarjetas de ejemplo.');
      return;
    }
    try {
      await deleteGalleryItem(item.id);
      await onRefresh();
      showStatus('ok', 'Tarjeta eliminada.');
    } catch (err) {
      showStatus('err', err instanceof Error ? err.message : 'Error al eliminar tarjeta.');
    }
  };

  const accent = ACCENT_THEME_MAP[draftProfile.accentTheme] ?? ACCENT_THEME_MAP.cobalt;
  const previewVisibleLinks = links.filter((l) => l.visible);

  return (
    <main className="max-w-6xl mx-auto px-4 sm:px-8 py-8 sm:py-10">
      {/* Admin Header Strip */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-zinc-200 mb-8">
        <div>
          <p className="text-xs text-zinc-500">
            Sesión administradora · {user.email}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-zinc-900 mt-1">
            Editor de perfil, imágenes y enlaces
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onSwitchToPublic}
            className="min-h-[40px] px-4 py-2 text-sm font-medium text-zinc-700 bg-white border border-zinc-200 rounded-lg hover:bg-zinc-50 transition-colors cursor-pointer whitespace-nowrap"
          >
            Ver como visitante
          </button>
          <button
            type="button"
            onClick={onSignOut}
            className="min-h-[40px] px-4 py-2 text-sm font-medium text-zinc-700 bg-zinc-100 rounded-lg hover:bg-zinc-200 inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
          >
            <LogOut className="w-4 h-4" aria-hidden="true" />
            <span>Cerrar sesión</span>
          </button>
        </div>
      </div>

      {/* Starter Seed Notice if DB is still empty */}
      {(!hasPersistedProfile || !hasPersistedLinks) && (
        <div className="mb-6 bg-white border border-zinc-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-zinc-900">
              Estás viendo la plantilla inicial de ejemplo
            </p>
            <p className="text-xs text-zinc-500 mt-0.5">
              Guárdala en tu base de datos para editar o eliminar estos enlaces de partida directamente.
            </p>
          </div>
          <button
            type="button"
            disabled={seeding}
            onClick={handleSeedStarter}
            className={`min-h-[40px] px-4 py-2 text-xs font-medium text-white rounded-lg shrink-0 whitespace-nowrap cursor-pointer disabled:opacity-60 ${accent.primaryBg} ${accent.primaryHover}`}
          >
            {seeding ? 'Guardando...' : 'Importar plantilla a mi cuenta'}
          </button>
        </div>
      )}

      {/* Status Toast */}
      {statusMessage && (
        <div
          role="status"
          className={`mb-6 px-4 py-3 rounded-xl border text-sm flex items-center justify-between gap-3 ${
            statusMessage.type === 'ok'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-red-50 border-red-200 text-red-900'
          }`}
        >
          <span>{statusMessage.text}</span>
          <button
            type="button"
            onClick={() => setStatusMessage(null)}
            className="text-xs underline cursor-pointer"
          >
            Ocultar
          </button>
        </div>
      )}

      {/* Main Split: Editor Workspace + Live Visitor Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left 7 Columns: Segmented Editor Controls */}
        <div className="lg:col-span-7 space-y-6">
          <div
            role="tablist"
            aria-label="Secciones del editor"
            className="inline-flex items-center gap-1 p-1 bg-zinc-100 rounded-xl w-full sm:w-auto overflow-x-auto"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'links'}
              onClick={() => setActiveTab('links')}
              className={`min-h-[40px] px-4 py-2 text-sm font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                activeTab === 'links'
                  ? 'bg-white text-zinc-900 shadow-xs'
                  : 'text-zinc-600 hover:text-zinc-900'
              }`}
            >
              Enlaces ({links.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'texts'}
              onClick={() => setActiveTab('texts')}
              className={`min-h-[40px] px-4 py-2 text-sm font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                activeTab === 'texts'
                  ? 'bg-white text-zinc-900 shadow-xs'
                  : 'text-zinc-600 hover:text-zinc-900'
              }`}
            >
              Textos e identidad
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'images'}
              onClick={() => setActiveTab('images')}
              className={`min-h-[40px] px-4 py-2 text-sm font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                activeTab === 'images'
                  ? 'bg-white text-zinc-900 shadow-xs'
                  : 'text-zinc-600 hover:text-zinc-900'
              }`}
            >
              Imágenes y galería
            </button>
          </div>

          {/* TAB 1: SOCIAL LINKS CRUD */}
          {activeTab === 'links' && (
            <section className="space-y-4">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h2 className="font-display text-xl font-semibold text-zinc-900">
                    Enlaces de redes sociales
                  </h2>
                  <p className="text-xs text-zinc-500 mt-0.5">
                    Los enlaces ocultos no son visibles ni accesibles para los visitantes externos.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={openNewLinkForm}
                  className={`min-h-[40px] px-4 py-2 text-sm font-medium text-white rounded-lg inline-flex items-center gap-2 whitespace-nowrap cursor-pointer ${accent.primaryBg} ${accent.primaryHover}`}
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  <span>Agregar enlace</span>
                </button>
              </div>

              {showLinkForm && (
                <form
                  onSubmit={handleSaveLink}
                  className="bg-white border border-zinc-200 rounded-2xl p-6 space-y-4"
                >
                  <h3 className="font-display text-lg font-semibold text-zinc-900">
                    {editingLinkId ? 'Editar enlace' : 'Nuevo enlace social'}
                  </h3>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-zinc-700 mb-1.5">
                        Plataforma
                      </label>
                      <select
                        value={linkPlatform}
                        onChange={(e) => {
                          const next = e.target.value as SocialPlatform;
                          setLinkPlatform(next);
                          if (!editingLinkId) {
                            setLinkTitle(getPlatformLabel(next));
                          }
                        }}
                        className="w-full min-h-[42px] px-3 py-2 text-sm bg-white border border-zinc-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-zinc-900"
                      >
                        {PLATFORM_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-zinc-700 mb-1.5">
                        Título visible ({linkTitle.length}/{LINK_LIMITS.title})
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={LINK_LIMITS.title}
                        value={linkTitle}
                        onChange={(e) => setLinkTitle(e.target.value)}
                        placeholder="Ej. Instagram oficial"
                        className="w-full min-h-[42px] px-3 py-2 text-sm border border-zinc-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-zinc-900"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-zinc-700 mb-1.5">
                      URL de destino
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={LINK_LIMITS.url}
                      value={linkUrl}
                      onChange={(e) => setLinkUrl(e.target.value)}
                      placeholder={
                        PLATFORM_OPTIONS.find((p) => p.value === linkPlatform)?.placeholderUrl ||
                        'https://...'
                      }
                      className="w-full min-h-[42px] px-3 py-2 text-sm border border-zinc-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-zinc-900"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-zinc-700 mb-1.5">
                      Descripción corta opcional ({linkSubtitle.length}/{LINK_LIMITS.subtitle})
                    </label>
                    <input
                      type="text"
                      maxLength={LINK_LIMITS.subtitle}
                      value={linkSubtitle}
                      onChange={(e) => setLinkSubtitle(e.target.value)}
                      placeholder="Ej. @miusuario · Reels y fotografía diaria"
                      className="w-full min-h-[42px] px-3 py-2 text-sm border border-zinc-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-zinc-900"
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-6 pt-1">
                    <label className="inline-flex items-center gap-2 text-sm text-zinc-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={linkVisible}
                        onChange={(e) => setLinkVisible(e.target.checked)}
                        className="w-4 h-4 rounded border-zinc-300"
                      />
                      <span>Visible al público</span>
                    </label>
                    <label className="inline-flex items-center gap-2 text-sm text-zinc-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={linkFeatured}
                        onChange={(e) => setLinkFeatured(e.target.checked)}
                        className="w-4 h-4 rounded border-zinc-300"
                      />
                      <span>Marcar como destacado</span>
                    </label>
                  </div>

                  <div className="flex items-center gap-3 pt-2">
                    <button
                      type="submit"
                      disabled={savingLink}
                      className={`min-h-[40px] px-5 py-2 text-sm font-medium text-white rounded-lg cursor-pointer disabled:opacity-60 ${accent.primaryBg} ${accent.primaryHover}`}
                    >
                      {savingLink ? 'Guardando...' : 'Guardar enlace'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowLinkForm(false)}
                      className="min-h-[40px] px-4 py-2 text-sm font-medium text-zinc-700 bg-zinc-100 rounded-lg hover:bg-zinc-200 cursor-pointer"
                    >
                      Cancelar
                    </button>
                  </div>
                </form>
              )}

              <div className="space-y-3">
                {links.map((link, idx) => (
                  <div
                    key={link.id}
                    className={`bg-white border rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                      link.visible ? 'border-zinc-200' : 'border-zinc-200/80 bg-zinc-50/70'
                    }`}
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className="w-10 h-10 rounded-lg bg-zinc-100 border border-zinc-200/70 flex items-center justify-center text-zinc-800 shrink-0">
                        <PlatformIcon platform={link.platform} className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 text-sm">
                          <span className="font-semibold text-zinc-900 truncate">{link.title}</span>
                          {!link.visible && (
                            <span className="text-xs text-zinc-500">· Oculto</span>
                          )}
                          {link.featured && (
                            <span className={`text-xs font-medium ${accent.textAccent}`}>
                              · Destacado
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-zinc-500 truncate">{link.url}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
                      <button
                        type="button"
                        onClick={() => handleMoveLink(idx, -1)}
                        disabled={idx === 0}
                        aria-label={`Subir ${link.title}`}
                        className="w-9 h-9 rounded-lg flex items-center justify-center text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowUp className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleMoveLink(idx, 1)}
                        disabled={idx === links.length - 1}
                        aria-label={`Bajar ${link.title}`}
                        className="w-9 h-9 rounded-lg flex items-center justify-center text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowDown className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleLinkProp(link, 'featured')}
                        aria-label={link.featured ? 'Quitar destacado' : 'Destacar enlace'}
                        className={`w-9 h-9 rounded-lg flex items-center justify-center hover:bg-zinc-100 cursor-pointer ${
                          link.featured ? 'text-amber-600' : 'text-zinc-400 hover:text-zinc-700'
                        }`}
                      >
                        <Star className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleLinkProp(link, 'visible')}
                        aria-label={link.visible ? 'Ocultar al público' : 'Mostrar al público'}
                        className="w-9 h-9 rounded-lg flex items-center justify-center text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 cursor-pointer"
                      >
                        {link.visible ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditLinkForm(link)}
                        aria-label={`Editar ${link.title}`}
                        className="w-9 h-9 rounded-lg flex items-center justify-center text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 cursor-pointer"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteLink(link)}
                        aria-label={`Eliminar ${link.title}`}
                        className="w-9 h-9 rounded-lg flex items-center justify-center text-zinc-400 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* TAB 2: TEXTS & IDENTITY */}
          {activeTab === 'texts' && (
            <form
              onSubmit={handleSaveTexts}
              className="bg-white border border-zinc-200 rounded-2xl p-6 space-y-5"
            >
              <h2 className="font-display text-xl font-semibold text-zinc-900">
                Textos e identidad visual
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1.5">
                    Nombre visible ({draftProfile.displayName.length}/{PROFILE_LIMITS.displayName})
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={PROFILE_LIMITS.displayName}
                    value={draftProfile.displayName}
                    onChange={(e) =>
                      setDraftProfile({ ...draftProfile, displayName: e.target.value })
                    }
                    className="w-full min-h-[42px] px-3 py-2 text-sm border border-zinc-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-zinc-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1.5">
                    Usuario / Handle ({draftProfile.handle.length}/{PROFILE_LIMITS.handle})
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={PROFILE_LIMITS.handle}
                    value={draftProfile.handle}
                    onChange={(e) => setDraftProfile({ ...draftProfile, handle: e.target.value })}
                    className="w-full min-h-[42px] px-3 py-2 text-sm border border-zinc-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-zinc-900"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1.5">
                    Titular profesional ({draftProfile.roleTitle.length}/{PROFILE_LIMITS.roleTitle})
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={PROFILE_LIMITS.roleTitle}
                    value={draftProfile.roleTitle}
                    onChange={(e) =>
                      setDraftProfile({ ...draftProfile, roleTitle: e.target.value })
                    }
                    className="w-full min-h-[42px] px-3 py-2 text-sm border border-zinc-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-zinc-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1.5">
                    Ubicación ({draftProfile.location.length}/{PROFILE_LIMITS.location})
                  </label>
                  <input
                    type="text"
                    maxLength={PROFILE_LIMITS.location}
                    value={draftProfile.location}
                    onChange={(e) =>
                      setDraftProfile({ ...draftProfile, location: e.target.value })
                    }
                    className="w-full min-h-[42px] px-3 py-2 text-sm border border-zinc-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-zinc-900"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1.5">
                  Biografía / Presentación ({draftProfile.bio.length}/{PROFILE_LIMITS.bio})
                </label>
                <textarea
                  rows={4}
                  maxLength={PROFILE_LIMITS.bio}
                  value={draftProfile.bio}
                  onChange={(e) => setDraftProfile({ ...draftProfile, bio: e.target.value })}
                  className="w-full px-3 py-2.5 text-sm border border-zinc-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-zinc-900"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1.5">
                    Correo de contacto público
                  </label>
                  <input
                    type="email"
                    maxLength={PROFILE_LIMITS.contactEmail}
                    value={draftProfile.contactEmail}
                    onChange={(e) =>
                      setDraftProfile({ ...draftProfile, contactEmail: e.target.value })
                    }
                    className="w-full min-h-[42px] px-3 py-2 text-sm border border-zinc-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-zinc-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1.5">
                    Texto del botón principal
                  </label>
                  <input
                    type="text"
                    maxLength={PROFILE_LIMITS.contactCtaLabel}
                    value={draftProfile.contactCtaLabel}
                    onChange={(e) =>
                      setDraftProfile({ ...draftProfile, contactCtaLabel: e.target.value })
                    }
                    className="w-full min-h-[42px] px-3 py-2 text-sm border border-zinc-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-zinc-900"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1.5">
                    Título de sección de enlaces
                  </label>
                  <input
                    type="text"
                    maxLength={PROFILE_LIMITS.linksSectionTitle}
                    value={draftProfile.linksSectionTitle}
                    onChange={(e) =>
                      setDraftProfile({ ...draftProfile, linksSectionTitle: e.target.value })
                    }
                    className="w-full min-h-[42px] px-3 py-2 text-sm border border-zinc-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-zinc-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1.5">
                    Título de galería visual
                  </label>
                  <input
                    type="text"
                    maxLength={PROFILE_LIMITS.gallerySectionTitle}
                    value={draftProfile.gallerySectionTitle}
                    onChange={(e) =>
                      setDraftProfile({ ...draftProfile, gallerySectionTitle: e.target.value })
                    }
                    className="w-full min-h-[42px] px-3 py-2 text-sm border border-zinc-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-zinc-900"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1.5">
                  Nota de pie de página
                </label>
                <input
                  type="text"
                  maxLength={PROFILE_LIMITS.footerNote}
                  value={draftProfile.footerNote}
                  onChange={(e) =>
                    setDraftProfile({ ...draftProfile, footerNote: e.target.value })
                  }
                  className="w-full min-h-[42px] px-3 py-2 text-sm border border-zinc-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-zinc-900"
                />
              </div>

              <div>
                <p className="text-xs font-medium text-zinc-700 mb-2">Color de acento</p>
                <div className="flex flex-wrap gap-3">
                  {(Object.keys(ACCENT_THEME_MAP) as AccentTheme[]).map((themeKey) => {
                    const item = ACCENT_THEME_MAP[themeKey];
                    const selected = draftProfile.accentTheme === themeKey;
                    return (
                      <button
                        key={themeKey}
                        type="button"
                        onClick={() => setDraftProfile({ ...draftProfile, accentTheme: themeKey })}
                        className={`min-h-[40px] px-3.5 py-2 rounded-lg border text-xs font-medium inline-flex items-center gap-2 transition-colors cursor-pointer ${
                          selected
                            ? 'border-zinc-900 bg-zinc-50 text-zinc-900'
                            : 'border-zinc-200 bg-white text-zinc-600 hover:border-zinc-300'
                        }`}
                      >
                        <span
                          className="w-3.5 h-3.5 rounded-full shrink-0"
                          style={{ backgroundColor: item.swatch }}
                          aria-hidden="true"
                        />
                        <span>{item.name}</span>
                        {selected && <Check className="w-3.5 h-3.5" aria-hidden="true" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={savingProfile}
                  className={`min-h-[44px] px-6 py-2.5 text-sm font-medium text-white rounded-lg cursor-pointer disabled:opacity-60 ${accent.primaryBg} ${accent.primaryHover}`}
                >
                  {savingProfile ? 'Guardando cambios...' : 'Guardar textos y publicar'}
                </button>
              </div>
            </form>
          )}

          {/* TAB 3: IMAGES & GALLERY */}
          {activeTab === 'images' && (
            <section className="space-y-6">
              {/* Avatar Editor Card */}
              <div className="bg-white border border-zinc-200 rounded-2xl p-6 space-y-4">
                <h2 className="font-display text-lg font-semibold text-zinc-900">
                  Foto de perfil (Avatar)
                </h2>
                <div className="flex flex-col sm:flex-row gap-5 items-start">
                  <div className="w-24 h-24 rounded-2xl overflow-hidden border border-zinc-200 bg-zinc-100 shrink-0">
                    <ResilientImage
                      src={resolveImageSrc(draftProfile.avatarUrl, mediaCache)}
                      alt="Vista previa de foto de perfil"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="flex-1 w-full space-y-3">
                    <div className="flex flex-wrap gap-2">
                      <label className="min-h-[40px] px-4 py-2 text-xs font-medium text-white bg-zinc-900 hover:bg-zinc-800 rounded-lg inline-flex items-center gap-2 cursor-pointer">
                        <Upload className="w-4 h-4" aria-hidden="true" />
                        <span>
                          {uploadingSlot === 'avatar' ? 'Subiendo...' : 'Subir imagen'}
                        </span>
                        <input
                          type="file"
                          accept="image/*"
                          disabled={uploadingSlot === 'avatar'}
                          onChange={(e) => handleUploadImageSlot('avatar', e)}
                          className="sr-only"
                        />
                      </label>
                    </div>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={avatarUrlInput}
                        onChange={(e) => setAvatarUrlInput(e.target.value)}
                        placeholder="https://... o ruta de imagen"
                        className="flex-1 min-h-[40px] px-3 py-1.5 text-xs border border-zinc-200 rounded-lg"
                      />
                      <button
                        type="button"
                        disabled={uploadingSlot === 'avatar'}
                        onClick={() => handleApplyImageUrl('avatar', avatarUrlInput)}
                        className="min-h-[40px] px-4 py-1.5 text-xs font-medium text-zinc-800 bg-zinc-100 hover:bg-zinc-200 rounded-lg cursor-pointer"
                      >
                        Aplicar URL
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Cover Banner Editor Card */}
              <div className="bg-white border border-zinc-200 rounded-2xl p-6 space-y-4">
                <h2 className="font-display text-lg font-semibold text-zinc-900">
                  Imagen de portada
                </h2>
                <div className="aspect-[16/7] w-full rounded-xl overflow-hidden border border-zinc-200 bg-zinc-100">
                  <ResilientImage
                    src={resolveImageSrc(draftProfile.coverUrl, mediaCache)}
                    alt="Vista previa de portada"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="flex flex-col sm:flex-row gap-3">
                  <label className="min-h-[40px] px-4 py-2 text-xs font-medium text-white bg-zinc-900 hover:bg-zinc-800 rounded-lg inline-flex items-center justify-center gap-2 cursor-pointer shrink-0">
                    <Upload className="w-4 h-4" aria-hidden="true" />
                    <span>{uploadingSlot === 'cover' ? 'Subiendo...' : 'Subir portada'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      disabled={uploadingSlot === 'cover'}
                      onChange={(e) => handleUploadImageSlot('cover', e)}
                      className="sr-only"
                    />
                  </label>
                  <div className="flex-1 flex gap-2">
                    <input
                      type="text"
                      value={coverUrlInput}
                      onChange={(e) => setCoverUrlInput(e.target.value)}
                      placeholder="https://... o ruta de imagen"
                      className="flex-1 min-h-[40px] px-3 py-1.5 text-xs border border-zinc-200 rounded-lg"
                    />
                    <button
                      type="button"
                      disabled={uploadingSlot === 'cover'}
                      onClick={() => handleApplyImageUrl('cover', coverUrlInput)}
                      className="min-h-[40px] px-4 py-1.5 text-xs font-medium text-zinc-800 bg-zinc-100 hover:bg-zinc-200 rounded-lg cursor-pointer shrink-0"
                    >
                      Aplicar URL
                    </button>
                  </div>
                </div>
              </div>

              {/* Gallery Cards Manager */}
              <div className="bg-white border border-zinc-200 rounded-2xl p-6 space-y-4">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <h2 className="font-display text-lg font-semibold text-zinc-900">
                      Tarjetas de galería visual ({gallery.length})
                    </h2>
                    <p className="text-xs text-zinc-500 mt-0.5">
                      Destaca fotografías, portadas o proyectos debajo de tus enlaces.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={openNewGalleryForm}
                    className={`min-h-[40px] px-4 py-2 text-xs font-medium text-white rounded-lg inline-flex items-center gap-2 whitespace-nowrap cursor-pointer ${accent.primaryBg} ${accent.primaryHover}`}
                  >
                    <Plus className="w-4 h-4" aria-hidden="true" />
                    <span>Añadir tarjeta</span>
                  </button>
                </div>

                {showGalleryForm && (
                  <form
                    onSubmit={handleSaveGalleryItem}
                    className="p-5 bg-zinc-50 border border-zinc-200 rounded-xl space-y-4"
                  >
                    <h3 className="font-display text-base font-semibold text-zinc-900">
                      {editingGalleryId ? 'Editar tarjeta visual' : 'Nueva tarjeta visual'}
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-medium text-zinc-700 mb-1">
                          Título
                        </label>
                        <input
                          type="text"
                          required
                          maxLength={GALLERY_LIMITS.title}
                          value={galTitle}
                          onChange={(e) => setGalTitle(e.target.value)}
                          className="w-full min-h-[40px] px-3 py-1.5 text-sm bg-white border border-zinc-200 rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-zinc-700 mb-1">
                          Enlace opcional al hacer clic
                        </label>
                        <input
                          type="text"
                          maxLength={GALLERY_LIMITS.linkUrl}
                          value={galLinkUrl}
                          onChange={(e) => setGalLinkUrl(e.target.value)}
                          placeholder="https://..."
                          className="w-full min-h-[40px] px-3 py-1.5 text-sm bg-white border border-zinc-200 rounded-lg"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-zinc-700 mb-1">
                        Descripción o pie de foto
                      </label>
                      <input
                        type="text"
                        maxLength={GALLERY_LIMITS.caption}
                        value={galCaption}
                        onChange={(e) => setGalCaption(e.target.value)}
                        className="w-full min-h-[40px] px-3 py-1.5 text-sm bg-white border border-zinc-200 rounded-lg"
                      />
                    </div>

                    <div className="space-y-2">
                      <label className="block text-xs font-medium text-zinc-700">
                        Imagen (URL o subida local)
                      </label>
                      <div className="flex flex-col sm:flex-row gap-2">
                        <label className="min-h-[40px] px-3.5 py-2 text-xs font-medium text-white bg-zinc-900 hover:bg-zinc-800 rounded-lg inline-flex items-center justify-center gap-2 cursor-pointer shrink-0">
                          <ImageIcon className="w-4 h-4" aria-hidden="true" />
                          <span>
                            {uploadingSlot === 'gallery_form' ? 'Procesando...' : 'Subir archivo'}
                          </span>
                          <input
                            type="file"
                            accept="image/*"
                            disabled={uploadingSlot === 'gallery_form'}
                            onChange={handleUploadGalleryImage}
                            className="sr-only"
                          />
                        </label>
                        <input
                          type="text"
                          required
                          value={galImageUrl}
                          onChange={(e) => setGalImageUrl(e.target.value)}
                          className="flex-1 min-h-[40px] px-3 py-1.5 text-xs bg-white border border-zinc-200 rounded-lg"
                        />
                      </div>
                      <div className="flex flex-wrap gap-2 pt-1">
                        {STUDIO_IMAGE_PRESETS.map((preset) => (
                          <button
                            key={preset.id}
                            type="button"
                            onClick={() => setGalImageUrl(preset.url)}
                            className="text-xs px-2.5 py-1 bg-white border border-zinc-200 rounded-md hover:border-zinc-400 cursor-pointer"
                          >
                            {preset.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <label className="inline-flex items-center gap-2 text-sm text-zinc-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={galVisible}
                        onChange={(e) => setGalVisible(e.target.checked)}
                        className="w-4 h-4 rounded border-zinc-300"
                      />
                      <span>Visible para visitantes</span>
                    </label>

                    <div className="flex items-center gap-3">
                      <button
                        type="submit"
                        disabled={savingGallery}
                        className={`min-h-[40px] px-4 py-2 text-xs font-medium text-white rounded-lg cursor-pointer disabled:opacity-60 ${accent.primaryBg} ${accent.primaryHover}`}
                      >
                        {savingGallery ? 'Guardando...' : 'Guardar tarjeta'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowGalleryForm(false)}
                        className="min-h-[40px] px-4 py-2 text-xs font-medium text-zinc-700 bg-zinc-200/70 rounded-lg hover:bg-zinc-200 cursor-pointer"
                      >
                        Cancelar
                      </button>
                    </div>
                  </form>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {gallery.map((item) => (
                    <div
                      key={item.id}
                      className="border border-zinc-200 rounded-xl overflow-hidden bg-white"
                    >
                      <div className="aspect-[4/3] bg-zinc-100">
                        <ResilientImage
                          src={resolveImageSrc(item.imageUrl, mediaCache)}
                          alt={item.title}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="p-4 flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-zinc-900 truncate">
                            {item.title}
                          </p>
                          <p className="text-xs text-zinc-500 truncate mt-0.5">
                            {item.visible ? 'Visible al público' : 'Oculta'}
                          </p>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => openEditGalleryForm(item)}
                            aria-label={`Editar ${item.title}`}
                            className="w-8 h-8 rounded-lg flex items-center justify-center text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 cursor-pointer"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteGalleryItem(item)}
                            aria-label={`Eliminar ${item.title}`}
                            className="w-8 h-8 rounded-lg flex items-center justify-center text-zinc-400 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          )}
        </div>

        {/* Right 5 Columns: Live Visitor Preview Card */}
        <aside className="lg:col-span-5 lg:sticky lg:top-24">
          <div className="bg-white border border-zinc-200 rounded-2xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-zinc-200 flex items-center justify-between">
              <span className="text-xs font-medium text-zinc-700">
                Vista previa para visitantes
              </span>
              <span className="text-xs text-zinc-500 tabular-nums">
                {previewVisibleLinks.length} visibles
              </span>
            </div>

            <div className="p-5 bg-[#FAFAFA]">
              <div className="bg-white border border-zinc-200 rounded-2xl overflow-hidden">
                <div className="relative h-28 bg-zinc-100">
                  <ResilientImage
                    src={resolveImageSrc(draftProfile.coverUrl, mediaCache)}
                    alt="Portada en vista previa"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute -bottom-8 left-5 w-16 h-16 rounded-2xl overflow-hidden border-2 border-white shadow-md bg-zinc-100">
                    <ResilientImage
                      src={resolveImageSrc(draftProfile.avatarUrl, mediaCache)}
                      alt="Avatar en vista previa"
                      className="w-full h-full object-cover"
                    />
                  </div>
                </div>

                <div className="pt-10 px-5 pb-5">
                  <p className="text-xs text-zinc-500">{draftProfile.handle}</p>
                  <h3 className="font-display text-xl font-semibold text-zinc-900 mt-0.5">
                    {draftProfile.displayName}
                  </h3>
                  <p className={`text-xs font-medium mt-0.5 ${accent.textAccent}`}>
                    {draftProfile.roleTitle}
                  </p>
                  <p className="text-xs text-zinc-600 leading-relaxed mt-3 line-clamp-3">
                    {draftProfile.bio}
                  </p>

                  <div className="mt-5 space-y-2">
                    {previewVisibleLinks.slice(0, 5).map((link) => (
                      <div
                        key={link.id}
                        className="flex items-center justify-between gap-3 px-3.5 py-2.5 bg-[#FAFAFA] border border-zinc-200 rounded-lg"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <PlatformIcon
                            platform={link.platform}
                            className="w-4 h-4 text-zinc-700 shrink-0"
                          />
                          <span className="text-xs font-medium text-zinc-900 truncate">
                            {link.title}
                          </span>
                        </div>
                        <span className="text-[11px] text-zinc-400 shrink-0">Abrir</span>
                      </div>
                    ))}
                    {previewVisibleLinks.length === 0 && (
                      <p className="text-xs text-zinc-400 text-center py-3">
                        Sin enlaces visibles actualmente.
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </main>
  );
}
