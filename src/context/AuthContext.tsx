import React, {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  useCallback,
  ReactNode,
} from 'react';
import {
  onAuthStateChanged,
  signInWithCredential,
  GoogleAuthProvider,
  signOut,
  User,
} from 'firebase/auth';
import { auth } from '../firebase';
import { toast } from 'react-hot-toast';
import { AlertTriangle, Loader2, RefreshCw, X } from 'lucide-react';
import { isInAppBrowser } from '../lib/inAppBrowser';
import { InAppBrowserNotice } from '../components/InAppBrowserBanner';
import { useTheme } from './ThemeContext';

const GIS_SCRIPT_SRC = 'https://accounts.google.com/gsi/client';
const GOOGLE_CLIENT_ID =
  '338287680859-pjut9qqi9lor8i81ugc54fgkb0s4k5l7.apps.googleusercontent.com';
const GIS_LOAD_TIMEOUT_MS = 10000;

export type GisStatus = 'loading' | 'ready' | 'error';

export interface GisCredentialResponse {
  credential?: string;
  select_by?: string;
}

export interface GisButtonOptions {
  type?: 'standard' | 'icon';
  theme?: 'outline' | 'filled_blue' | 'filled_black';
  size?: 'large' | 'medium' | 'small';
  text?: 'signin_with' | 'signup_with' | 'continue_with' | 'signin';
  shape?: 'rectangular' | 'pill' | 'circle' | 'square';
  logo_alignment?: 'left' | 'center';
  width?: number | string;
}

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: {
          initialize: (config: {
            client_id: string;
            callback: (response: GisCredentialResponse) => void;
            ux_mode?: 'popup' | 'redirect';
            auto_select?: boolean;
            cancel_on_tap_outside?: boolean;
          }) => void;
          renderButton: (parent: HTMLElement, options: GisButtonOptions) => void;
        };
      };
    };
  }
}

interface AuthContextType {
  currentUser: User | null;
  loading: boolean;
  isSigningIn: boolean;
  gisStatus: GisStatus;
  gisError: string | null;
  retryLoadGis: () => void;
  openInAppWarning: () => void;
  signInWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

let gisLoadPromise: Promise<void> | null = null;
let gisInitialized = false;

const loadGisScript = (): Promise<void> => {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Window unavailable'));
  }

  if (window.google?.accounts?.id) {
    return Promise.resolve();
  }

  if (gisLoadPromise) {
    return gisLoadPromise;
  }

  gisLoadPromise = new Promise<void>((resolve, reject) => {
    const existingScript = document.querySelector<HTMLScriptElement>(
      `script[src="${GIS_SCRIPT_SRC}"]`
    );
    const script = existingScript || document.createElement('script');
    let settled = false;

    const cleanup = (timerId: number) => {
      window.clearTimeout(timerId);
      script.removeEventListener('load', onLoad);
      script.removeEventListener('error', onError);
    };

    const fail = (timerId: number, reason: string) => {
      if (settled) return;
      settled = true;
      cleanup(timerId);
      gisLoadPromise = null;
      if (script.parentNode) {
        script.parentNode.removeChild(script);
      }
      reject(new Error(reason));
    };

    const onLoad = () => {
      if (settled) return;
      if (window.google?.accounts?.id) {
        settled = true;
        cleanup(timerId);
        resolve();
      } else {
        fail(timerId, 'Google Sign-In API unavailable after script load.');
      }
    };

    const onError = () => {
      fail(timerId, 'Failed to load Google Sign-In script.');
    };

    const timerId = window.setTimeout(() => {
      if (window.google?.accounts?.id) {
        onLoad();
      } else {
        fail(timerId, 'Google Sign-In script timed out.');
      }
    }, GIS_LOAD_TIMEOUT_MS);

    script.addEventListener('load', onLoad);
    script.addEventListener('error', onError);

    if (!existingScript) {
      script.src = GIS_SCRIPT_SRC;
      script.async = true;
      script.defer = true;
      document.head.appendChild(script);
    }
  });

  return gisLoadPromise;
};

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [gisStatus, setGisStatus] = useState<GisStatus>('loading');
  const [gisError, setGisError] = useState<string | null>(null);
  const [showInAppPrompt, setShowInAppPrompt] = useState(false);
  const [showLoginModal, setShowLoginModal] = useState(false);
  const modalButtonRef = useRef<HTMLDivElement | null>(null);

  const handleCredentialResponse = useCallback(async (response: GisCredentialResponse) => {
    const idToken = response?.credential;
    if (!idToken || typeof idToken !== 'string') {
      toast.error('Google se login tasdeeq nahi ho saki. Dobara koshish karein.');
      return;
    }

    setIsSigningIn(true);
    try {
      const credential = GoogleAuthProvider.credential(idToken);
      await signInWithCredential(auth, credential);
      setShowLoginModal(false);
      toast.success('Login ho gaya!');
    } catch (error: any) {
      console.error('Credential login error:', error?.code || 'unknown');
      if (error?.code === 'auth/account-exists-with-different-credential') {
        toast.error('Yeh email kisi aur login tareeqay se registered hai.');
      } else if (error?.code === 'auth/network-request-failed') {
        toast.error('Internet connection check karein aur dobara try karein.');
      } else {
        toast.error('Login nahi hua. Dobara try karein.');
      }
    } finally {
      setIsSigningIn(false);
    }
  }, []);

  const initGis = useCallback(async () => {
    if (typeof window === 'undefined') return;
    setGisStatus('loading');
    setGisError(null);

    try {
      await loadGisScript();
      if (!window.google?.accounts?.id) {
        throw new Error('Google Sign-In API unavailable.');
      }
      if (!gisInitialized) {
        window.google.accounts.id.initialize({
          client_id: GOOGLE_CLIENT_ID,
          ux_mode: 'popup',
          callback: handleCredentialResponse,
          auto_select: false,
          cancel_on_tap_outside: true,
        });
        gisInitialized = true;
      }
      setGisStatus('ready');
    } catch {
      setGisStatus('error');
      setGisError(
        'Google Sign-In load nahi ho saka. Internet connection ya ad-blocker check karke dobara koshish karein. (Unable to load Google Sign-In script.)'
      );
    }
  }, [handleCredentialResponse]);

  useEffect(() => {
    initGis();
  }, [initGis]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
      setLoading(false);
      if (user) {
        setShowLoginModal(false);
      }
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    if (!showLoginModal || gisStatus !== 'ready' || !modalButtonRef.current) return;
    if (!window.google?.accounts?.id) return;

    modalButtonRef.current.replaceChildren();
    window.google.accounts.id.renderButton(modalButtonRef.current, {
      type: 'standard',
      theme: isDark ? 'filled_black' : 'outline',
      size: 'large',
      text: 'signin_with',
      shape: 'pill',
      logo_alignment: 'left',
      width: 260,
    });
  }, [showLoginModal, gisStatus, isDark]);

  const retryLoadGis = useCallback(() => {
    gisLoadPromise = null;
    initGis();
  }, [initGis]);

  const openInAppWarning = useCallback(() => {
    setShowInAppPrompt(true);
  }, []);

  const signInWithGoogle = useCallback(async () => {
    if (isInAppBrowser()) {
      setShowInAppPrompt(true);
      return;
    }
    setShowLoginModal(true);
  }, []);

  const logout = async () => {
    try {
      await signOut(auth);
    } catch (error) {
      console.error('Logout Error:', error);
      throw error;
    }
  };

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        loading,
        isSigningIn,
        gisStatus,
        gisError,
        retryLoadGis,
        openInAppWarning,
        signInWithGoogle,
        logout,
      }}
    >
      {!loading && children}

      {showInAppPrompt && (
        <InAppBrowserNotice
          variant="modal"
          onDismiss={() => setShowInAppPrompt(false)}
        />
      )}

      {showLoginModal && !currentUser && (
        <div
          className="fixed inset-0 z-[135] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="gis-login-modal-title"
        >
          <div
            className={`absolute inset-0 backdrop-blur-sm ${
              isDark ? 'bg-black/75' : 'bg-slate-900/55'
            }`}
            onClick={() => !isSigningIn && setShowLoginModal(false)}
          />
          <div
            className={`relative z-10 w-full max-w-sm rounded-3xl border p-6 text-center shadow-2xl ${
              isDark
                ? 'border-[#3f3f63] bg-[#141428] text-[#f8fafc]'
                : 'border-[#cbd5e1] bg-[#ffffff] text-[#0f172a]'
            }`}
          >
            <button
              type="button"
              onClick={() => setShowLoginModal(false)}
              disabled={isSigningIn}
              aria-label="Close"
              className={`absolute right-4 top-4 rounded-full p-1.5 transition-colors disabled:opacity-40 ${
                isDark
                  ? 'text-[#cbd5e1] hover:bg-white/10'
                  : 'text-[#475569] hover:bg-slate-100'
              }`}
            >
              <X size={18} />
            </button>

            <h3
              id="gis-login-modal-title"
              className="font-display text-xl font-extrabold tracking-tight"
            >
              Google se Login Karein
            </h3>
            <p
              className={`mt-2 text-sm leading-relaxed ${
                isDark ? 'text-[#cbd5e1]' : 'text-[#334155]'
              }`}
            >
              Apne Google account se secure popup login ke liye neeche button dabayein.
            </p>

            <div className="mt-6 flex min-h-[48px] flex-col items-center justify-center gap-3">
              {isSigningIn ? (
                <div className="inline-flex items-center gap-2 text-sm font-bold text-[#0f766e]">
                  <Loader2 size={18} className="animate-spin" />
                  Signing in...
                </div>
              ) : gisStatus === 'loading' ? (
                <div
                  className={`inline-flex items-center gap-2 text-sm font-medium ${
                    isDark ? 'text-[#cbd5e1]' : 'text-[#334155]'
                  }`}
                >
                  <Loader2 size={18} className="animate-spin" />
                  Loading Google Sign-In...
                </div>
              ) : gisStatus === 'error' ? (
                <div className="w-full space-y-3">
                  <div
                    className={`flex items-start gap-2 rounded-xl border p-3 text-left text-xs leading-relaxed ${
                      isDark
                        ? 'border-[#f87171]/40 bg-[#450a0a]/60 text-[#fecaca]'
                        : 'border-[#dc2626]/40 bg-[#fef2f2] text-[#991b1b]'
                    }`}
                  >
                    <AlertTriangle size={16} className="mt-0.5 shrink-0" />
                    <span>{gisError}</span>
                  </div>
                  <button
                    type="button"
                    onClick={retryLoadGis}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#0f766e] px-4 py-2.5 text-sm font-bold text-[#ffffff] transition-colors hover:bg-[#115e59]"
                  >
                    <RefreshCw size={15} />
                    Dobara Koshish Karein / Retry
                  </button>
                </div>
              ) : (
                <div ref={modalButtonRef} className="flex justify-center" />
              )}
            </div>
          </div>
        </div>
      )}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
