import { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  DEFAULT_GALLERY,
  DEFAULT_LINKS,
  DEFAULT_PROFILE,
  GALLERY_LIMITS,
  GalleryItem,
  LINK_LIMITS,
  PROFILE_LIMITS,
  SiteProfile,
  SocialLink,
} from '../types/profile';

export const BOOTSTRAP_ADMIN_EMAIL = 'jfhv010702@gmail.com';

export interface HubPayload {
  profile: SiteProfile;
  links: SocialLink[];
  gallery: GalleryItem[];
  mediaCache: Record<string, string>;
  hasPersistedProfile: boolean;
  hasPersistedLinks: boolean;
  hasPersistedGallery: boolean;
}

export async function checkUserIsAdmin(user: User | null): Promise<boolean> {
  if (!user || !user.emailVerified) return false;
  if (user.email?.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL.toLowerCase()) {
    return true;
  }
  try {
    const adminSnap = await getDoc(doc(db, 'admins', user.uid));
    return adminSnap.exists();
  } catch {
    return false;
  }
}

export async function fetchPublicHubData(isAdmin: boolean): Promise<HubPayload> {
  let profile: SiteProfile = { ...DEFAULT_PROFILE };
  let hasPersistedProfile = false;

  try {
    const profileSnap = await getDoc(doc(db, 'site_profile', 'main'));
    if (profileSnap.exists()) {
      const data = profileSnap.data() as Partial<SiteProfile>;
      profile = {
        ...DEFAULT_PROFILE,
        ...data,
      };
      hasPersistedProfile = true;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, 'site_profile/main');
  }

  let links: SocialLink[] = [];
  let hasPersistedLinks = false;
  try {
    const linksQuery = isAdmin
      ? query(collection(db, 'social_links'), limit(50))
      : query(collection(db, 'social_links'), where('visible', '==', true), limit(50));
    const linksSnap = await getDocs(linksQuery);
    if (!linksSnap.empty) {
      hasPersistedLinks = true;
      links = linksSnap.docs
        .map((d) => ({
          id: d.id,
          ...(d.data() as Omit<SocialLink, 'id'>),
        }))
        .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
    } else if (!hasPersistedProfile) {
      links = [...DEFAULT_LINKS];
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'social_links');
  }

  let gallery: GalleryItem[] = [];
  let hasPersistedGallery = false;
  try {
    const galleryQuery = isAdmin
      ? query(collection(db, 'gallery_items'), limit(20))
      : query(collection(db, 'gallery_items'), where('visible', '==', true), limit(20));
    const gallerySnap = await getDocs(galleryQuery);
    if (!gallerySnap.empty) {
      hasPersistedGallery = true;
      gallery = gallerySnap.docs
        .map((d) => ({
          id: d.id,
          ...(d.data() as Omit<GalleryItem, 'id'>),
        }))
        .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
    } else if (!hasPersistedProfile) {
      gallery = [...DEFAULT_GALLERY];
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'gallery_items');
  }

  // Resolve any media:<id> references cleanly
  const mediaIds = new Set<string>();
  [profile.avatarUrl, profile.coverUrl, ...gallery.map((g) => g.imageUrl)].forEach((ref) => {
    if (ref && ref.startsWith('media:')) {
      mediaIds.add(ref.slice('media:'.length));
    }
  });

  const mediaCache: Record<string, string> = {};
  await Promise.all(
    Array.from(mediaIds).map(async (mediaId) => {
      try {
        const mediaSnap = await getDoc(doc(db, 'site_media', mediaId));
        if (mediaSnap.exists()) {
          const data = mediaSnap.data() as { dataUrl?: string };
          if (data.dataUrl) {
            mediaCache[mediaId] = data.dataUrl;
          }
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.GET, `site_media/${mediaId}`);
      }
    })
  );

  return {
    profile,
    links,
    gallery,
    mediaCache,
    hasPersistedProfile,
    hasPersistedLinks,
    hasPersistedGallery,
  };
}

function clampString(val: string, maxLen: number): string {
  return val.trim().slice(0, maxLen);
}

export async function saveSiteProfile(profile: SiteProfile, uid: string): Promise<void> {
  const payload = {
    displayName: clampString(profile.displayName || 'Mi Perfil', PROFILE_LIMITS.displayName),
    handle: clampString(profile.handle || '@perfil', PROFILE_LIMITS.handle),
    roleTitle: clampString(profile.roleTitle || 'Perfil personal', PROFILE_LIMITS.roleTitle),
    location: clampString(profile.location, PROFILE_LIMITS.location),
    bio: clampString(profile.bio, PROFILE_LIMITS.bio),
    contactEmail: clampString(profile.contactEmail, PROFILE_LIMITS.contactEmail),
    contactCtaLabel: clampString(profile.contactCtaLabel, PROFILE_LIMITS.contactCtaLabel),
    linksSectionTitle: clampString(profile.linksSectionTitle, PROFILE_LIMITS.linksSectionTitle),
    gallerySectionTitle: clampString(profile.gallerySectionTitle, PROFILE_LIMITS.gallerySectionTitle),
    footerNote: clampString(profile.footerNote, PROFILE_LIMITS.footerNote),
    avatarUrl: clampString(profile.avatarUrl, PROFILE_LIMITS.imageUrl),
    coverUrl: clampString(profile.coverUrl, PROFILE_LIMITS.imageUrl),
    accentTheme: profile.accentTheme,
    updatedAt: serverTimestamp(),
    updatedBy: uid,
  };

  try {
    await setDoc(doc(db, 'site_profile', 'main'), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'site_profile/main');
  }
}

export async function uploadSiteMedia(
  mediaId: string,
  dataUrl: string,
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp',
  uid: string
): Promise<void> {
  const safeId = mediaId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 64);
  try {
    await setDoc(doc(db, 'site_media', safeId), {
      dataUrl,
      mimeType,
      updatedAt: serverTimestamp(),
      updatedBy: uid,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `site_media/${safeId}`);
  }
}

export async function createSocialLink(
  input: Omit<SocialLink, 'id' | 'ownerId'>,
  uid: string
): Promise<string> {
  const newRef = doc(collection(db, 'social_links'));
  try {
    await setDoc(newRef, {
      platform: input.platform,
      title: clampString(input.title, LINK_LIMITS.title),
      subtitle: clampString(input.subtitle, LINK_LIMITS.subtitle),
      url: clampString(input.url, LINK_LIMITS.url),
      featured: Boolean(input.featured),
      visible: Boolean(input.visible),
      order: Math.max(0, Math.min(1000, Math.round(input.order))),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      ownerId: uid,
    });
    return newRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `social_links/${newRef.id}`);
  }
}

export async function updateSocialLink(
  linkId: string,
  input: Omit<SocialLink, 'id' | 'ownerId'>
): Promise<void> {
  try {
    await updateDoc(doc(db, 'social_links', linkId), {
      platform: input.platform,
      title: clampString(input.title, LINK_LIMITS.title),
      subtitle: clampString(input.subtitle, LINK_LIMITS.subtitle),
      url: clampString(input.url, LINK_LIMITS.url),
      featured: Boolean(input.featured),
      visible: Boolean(input.visible),
      order: Math.max(0, Math.min(1000, Math.round(input.order))),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `social_links/${linkId}`);
  }
}

export async function deleteSocialLink(linkId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'social_links', linkId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `social_links/${linkId}`);
  }
}

export async function reorderSocialLinks(links: SocialLink[]): Promise<void> {
  const batch = writeBatch(db);
  links.forEach((link, idx) => {
    batch.update(doc(db, 'social_links', link.id), {
      order: idx,
      updatedAt: serverTimestamp(),
    });
  });
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'social_links');
  }
}

export async function createGalleryItem(
  input: Omit<GalleryItem, 'id' | 'ownerId'>,
  uid: string
): Promise<string> {
  const newRef = doc(collection(db, 'gallery_items'));
  try {
    await setDoc(newRef, {
      title: clampString(input.title, GALLERY_LIMITS.title),
      caption: clampString(input.caption, GALLERY_LIMITS.caption),
      imageUrl: clampString(input.imageUrl, GALLERY_LIMITS.imageUrl),
      linkUrl: clampString(input.linkUrl, GALLERY_LIMITS.linkUrl),
      visible: Boolean(input.visible),
      order: Math.max(0, Math.min(100, Math.round(input.order))),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      ownerId: uid,
    });
    return newRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `gallery_items/${newRef.id}`);
  }
}

export async function updateGalleryItem(
  itemId: string,
  input: Omit<GalleryItem, 'id' | 'ownerId'>
): Promise<void> {
  try {
    await updateDoc(doc(db, 'gallery_items', itemId), {
      title: clampString(input.title, GALLERY_LIMITS.title),
      caption: clampString(input.caption, GALLERY_LIMITS.caption),
      imageUrl: clampString(input.imageUrl, GALLERY_LIMITS.imageUrl),
      linkUrl: clampString(input.linkUrl, GALLERY_LIMITS.linkUrl),
      visible: Boolean(input.visible),
      order: Math.max(0, Math.min(100, Math.round(input.order))),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `gallery_items/${itemId}`);
  }
}

export async function deleteGalleryItem(itemId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'gallery_items', itemId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `gallery_items/${itemId}`);
  }
}

export async function seedStarterTemplate(
  profile: SiteProfile,
  links: SocialLink[],
  gallery: GalleryItem[],
  uid: string
): Promise<void> {
  const batch = writeBatch(db);

  batch.set(doc(db, 'site_profile', 'main'), {
    displayName: clampString(profile.displayName, PROFILE_LIMITS.displayName),
    handle: clampString(profile.handle, PROFILE_LIMITS.handle),
    roleTitle: clampString(profile.roleTitle, PROFILE_LIMITS.roleTitle),
    location: clampString(profile.location, PROFILE_LIMITS.location),
    bio: clampString(profile.bio, PROFILE_LIMITS.bio),
    contactEmail: clampString(profile.contactEmail, PROFILE_LIMITS.contactEmail),
    contactCtaLabel: clampString(profile.contactCtaLabel, PROFILE_LIMITS.contactCtaLabel),
    linksSectionTitle: clampString(profile.linksSectionTitle, PROFILE_LIMITS.linksSectionTitle),
    gallerySectionTitle: clampString(profile.gallerySectionTitle, PROFILE_LIMITS.gallerySectionTitle),
    footerNote: clampString(profile.footerNote, PROFILE_LIMITS.footerNote),
    avatarUrl: clampString(profile.avatarUrl, PROFILE_LIMITS.imageUrl),
    coverUrl: clampString(profile.coverUrl, PROFILE_LIMITS.imageUrl),
    accentTheme: profile.accentTheme,
    updatedAt: serverTimestamp(),
    updatedBy: uid,
  });

  links.forEach((link, idx) => {
    const linkRef = doc(collection(db, 'social_links'));
    batch.set(linkRef, {
      platform: link.platform,
      title: clampString(link.title, LINK_LIMITS.title),
      subtitle: clampString(link.subtitle, LINK_LIMITS.subtitle),
      url: clampString(link.url, LINK_LIMITS.url),
      featured: Boolean(link.featured),
      visible: Boolean(link.visible),
      order: idx,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      ownerId: uid,
    });
  });

  gallery.forEach((item, idx) => {
    const galRef = doc(collection(db, 'gallery_items'));
    batch.set(galRef, {
      title: clampString(item.title, GALLERY_LIMITS.title),
      caption: clampString(item.caption, GALLERY_LIMITS.caption),
      imageUrl: clampString(item.imageUrl, GALLERY_LIMITS.imageUrl),
      linkUrl: clampString(item.linkUrl, GALLERY_LIMITS.linkUrl),
      visible: Boolean(item.visible),
      order: idx,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      ownerId: uid,
    });
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'seedStarterTemplate');
  }
}
