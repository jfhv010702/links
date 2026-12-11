import { Lock, LogOut, ShieldAlert, X } from 'lucide-react';
import { User } from 'firebase/auth';

interface AdminAuthModalProps {
  open: boolean;
  user: User | null;
  isAdmin: boolean;
  authLoading: boolean;
  authError: string | null;
  onClose: () => void;
  onSignIn: () => void;
  onSignOut: () => void;
}

export function AdminAuthModal({
  open,
  user,
  isAdmin,
  authLoading,
  authError,
  onClose,
  onSignIn,
  onSignOut,
}: AdminAuthModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/45 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-auth-title"
    >
      <div className="bg-white border border-zinc-200 rounded-2xl max-w-md w-full p-6 sm:p-8 shadow-xl relative">
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar ventana"
          className="absolute top-4 right-4 w-10 h-10 flex items-center justify-center rounded-lg text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {!user ? (
          <div>
            <div className="w-11 h-11 rounded-xl bg-zinc-100 border border-zinc-200 flex items-center justify-center text-zinc-900 mb-5">
              <Lock className="w-5 h-5" aria-hidden="true" />
            </div>
            <h2
              id="admin-auth-title"
              className="font-display text-2xl font-semibold text-zinc-900 mb-2 headline-balance"
            >
              Acceso de administración
            </h2>
            <p className="text-sm text-zinc-600 leading-relaxed mb-6">
              Solo la cuenta administradora autorizada puede editar textos, imágenes y enlaces de esta
              página. Los visitantes externos solo tienen acceso de lectura.
            </p>

            {authError && (
              <div className="mb-5 p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 leading-relaxed">
                {authError}
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-3">
              <button
                type="button"
                disabled={authLoading}
                onClick={onSignIn}
                className="flex-1 min-h-[44px] px-5 py-2.5 text-sm font-medium text-white bg-zinc-900 rounded-lg hover:bg-zinc-800 disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap"
              >
                {authLoading ? 'Conectando...' : 'Iniciar sesión con Google'}
              </button>
              <button
                type="button"
                onClick={onClose}
                className="min-h-[44px] px-5 py-2.5 text-sm font-medium text-zinc-700 bg-zinc-100 rounded-lg hover:bg-zinc-200 transition-colors cursor-pointer whitespace-nowrap"
              >
                Cancelar
              </button>
            </div>
          </div>
        ) : !isAdmin ? (
          <div>
            <div className="w-11 h-11 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-800 mb-5">
              <ShieldAlert className="w-5 h-5" aria-hidden="true" />
            </div>
            <h2
              id="admin-auth-title"
              className="font-display text-2xl font-semibold text-zinc-900 mb-2 headline-balance"
            >
              Cuenta sin permisos de edición
            </h2>
            <p className="text-sm text-zinc-600 leading-relaxed mb-4">
              Has iniciado sesión como{' '}
              <span className="font-medium text-zinc-900">{user.email}</span>, pero esta cuenta no
              administra la página. Solo puedes visualizar los enlaces públicos.
            </p>

            <div className="flex flex-col sm:flex-row gap-3 mt-6">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 min-h-[44px] px-5 py-2.5 text-sm font-medium text-white bg-zinc-900 rounded-lg hover:bg-zinc-800 transition-colors cursor-pointer whitespace-nowrap"
              >
                Volver a la vista pública
              </button>
              <button
                type="button"
                onClick={onSignOut}
                className="min-h-[44px] px-4 py-2.5 text-sm font-medium text-zinc-700 bg-zinc-100 rounded-lg hover:bg-zinc-200 transition-colors inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
              >
                <LogOut className="w-4 h-4" aria-hidden="true" />
                <span>Cerrar sesión</span>
              </button>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
