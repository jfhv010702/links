/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import { AdminAuthModal } from './components/AdminAuthModal';
import { AdminEditor } from './components/AdminEditor';
import { ErrorBoundary } from './components/ErrorBoundary';
import { PublicView } from './components/PublicView';
import { TopBar } from './components/TopBar';
import { auth, googleProvider } from './lib/firebase';
import { checkUserIsAdmin, fetchPublicHubData, HubPayload } from './services/profileService';
import { DEFAULT_GALLERY, DEFAULT_LINKS, DEFAULT_PROFILE } from './types/profile';

function SocialHubShell() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [viewMode, setViewMode] = useState<'public' | 'admin'>('public');

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [loadingData, setLoadingData] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [hubData, setHubData] = useState<HubPayload>({
    profile: DEFAULT_PROFILE,
    links: DEFAULT_LINKS,
    gallery: DEFAULT_GALLERY,
    mediaCache: {},
    hasPersistedProfile: false,
    hasPersistedLinks: false,
    hasPersistedGallery: false,
  });

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      const adminStatus = await checkUserIsAdmin(nextUser);
      setIsAdmin(adminStatus);
      setAuthReady(true);
      if (!adminStatus) {
        setViewMode('public');
      }
    });
    return unsubscribe;
  }, []);

  const loadHubData = useCallback(async () => {
    setLoadingData(true);
    setLoadError(null);
    try {
      const payload = await fetchPublicHubData(isAdmin);
      setHubData(payload);
    } catch (err) {
      let msg = 'No se pudo cargar la información de la página.';
      if (err instanceof Error) {
        try {
          const parsed = JSON.parse(err.message) as { error?: string };
          if (parsed.error) msg = parsed.error;
        } catch {
          msg = err.message;
        }
      }
      setLoadError(msg);
    } finally {
      setLoadingData(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    if (!authReady) return;
    loadHubData();
  }, [authReady, loadHubData]);

  const handleOpenAdmin = () => {
    setAuthError(null);
    if (isAdmin && user) {
      setViewMode('admin');
      return;
    }
    setAuthModalOpen(true);
  };

  const handleSignIn = async () => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const adminStatus = await checkUserIsAdmin(result.user);
      setIsAdmin(adminStatus);
      if (adminStatus) {
        setAuthModalOpen(false);
        setViewMode('admin');
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'No se pudo iniciar sesión.';
      if (msg.includes('popup-closed-by-user')) {
        setAuthError('Se cerró la ventana de acceso antes de completar el inicio de sesión.');
      } else {
        setAuthError(msg);
      }
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setIsAdmin(false);
    setViewMode('public');
    setAuthModalOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#FAFAFA] text-[#111315]">
      <TopBar
        brandName={hubData.profile.displayName}
        accentTheme={hubData.profile.accentTheme}
        viewMode={viewMode === 'admin' && isAdmin ? 'admin' : 'public'}
        isAdmin={isAdmin}
        onSwitchToPublic={() => setViewMode('public')}
        onOpenAdmin={handleOpenAdmin}
      />

      {loadError && (
        <div className="max-w-6xl mx-auto px-4 sm:px-8 pt-6">
          <div className="bg-red-50 border border-red-200 text-red-900 rounded-xl px-4 py-3 text-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <span>{loadError}</span>
            <button
              type="button"
              onClick={loadHubData}
              className="px-3.5 py-1.5 text-xs font-medium bg-white border border-red-200 rounded-lg hover:bg-red-100 cursor-pointer self-start sm:self-auto"
            >
              Reintentar
            </button>
          </div>
        </div>
      )}

      {viewMode === 'admin' && isAdmin && user ? (
        <AdminEditor
          user={user}
          profile={hubData.profile}
          links={hubData.links}
          gallery={hubData.gallery}
          mediaCache={hubData.mediaCache}
          hasPersistedProfile={hubData.hasPersistedProfile}
          hasPersistedLinks={hubData.hasPersistedLinks}
          onRefresh={loadHubData}
          onSignOut={handleSignOut}
          onSwitchToPublic={() => setViewMode('public')}
        />
      ) : (
        <PublicView
          profile={hubData.profile}
          links={hubData.links}
          gallery={hubData.gallery}
          mediaCache={hubData.mediaCache}
          loading={loadingData}
          onOpenAdmin={handleOpenAdmin}
          isAdmin={isAdmin}
        />
      )}

      <AdminAuthModal
        open={authModalOpen}
        user={user}
        isAdmin={isAdmin}
        authLoading={authLoading}
        authError={authError}
        onClose={() => setAuthModalOpen(false)}
        onSignIn={handleSignIn}
        onSignOut={handleSignOut}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <SocialHubShell />
    </ErrorBoundary>
  );
}
