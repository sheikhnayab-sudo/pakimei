import React, { useEffect, useRef } from 'react';
import { AlertTriangle, ExternalLink, Loader2, RefreshCw } from 'lucide-react';
import { useAuth, type GisButtonOptions } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { isInAppBrowser } from '../lib/inAppBrowser';

interface GoogleSignInButtonProps {
  size?: GisButtonOptions['size'];
  text?: GisButtonOptions['text'];
  shape?: 'rectangular' | 'pill';
  width?: number;
  className?: string;
  compactError?: boolean;
}

const GoogleSignInButton: React.FC<GoogleSignInButtonProps> = ({
  size = 'large',
  text = 'signin_with',
  shape = 'pill',
  width,
  className = '',
  compactError = false,
}) => {
  const {
    gisStatus,
    gisError,
    isSigningIn,
    retryLoadGis,
    openInAppWarning,
    signInWithGoogle,
  } = useAuth();
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const containerRef = useRef<HTMLDivElement | null>(null);
  const inApp = isInAppBrowser();

  useEffect(() => {
    if (inApp || gisStatus !== 'ready' || !containerRef.current) return;
    if (!window.google?.accounts?.id) return;

    const options: GisButtonOptions = {
      type: 'standard',
      theme: isDark ? 'filled_black' : 'outline',
      size: size as GisButtonOptions['size'],
      text: text as GisButtonOptions['text'],
      shape: shape as GisButtonOptions['shape'],
      logo_alignment: 'left',
      ...(width ? { width } : {}),
    };

    containerRef.current.replaceChildren();
    window.google.accounts.id.renderButton(containerRef.current, options);
  }, [inApp, gisStatus, isDark, size, text, shape, width]);

  if (inApp) {
    return (
      <button
        type="button"
        onClick={openInAppWarning}
        className={`inline-flex items-center justify-center gap-2 rounded-full bg-[#0f766e] px-4 py-2 text-xs font-bold text-[#ffffff] shadow-sm transition-colors hover:bg-[#115e59] ${className}`}
      >
        <ExternalLink size={14} />
        Open in Chrome to Sign In
      </button>
    );
  }

  if (isSigningIn) {
    return (
      <div
        className={`inline-flex items-center justify-center gap-2 rounded-full border px-4 py-2 text-xs font-bold ${
          isDark
            ? 'border-[#3f3f63] bg-[#1e1e3a] text-[#f8fafc]'
            : 'border-[#cbd5e1] bg-[#f1f5f9] text-[#0f172a]'
        } ${className}`}
      >
        <Loader2 size={14} className="animate-spin" />
        Signing in...
      </div>
    );
  }

  if (gisStatus === 'error') {
    if (compactError) {
      return (
        <button
          type="button"
          onClick={signInWithGoogle}
          title={gisError || 'Google Sign-In failed to load'}
          className={`inline-flex items-center justify-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold transition-colors ${
            isDark
              ? 'border-[#f87171]/50 bg-[#450a0a] text-[#fecaca] hover:bg-[#7f1d1d]'
              : 'border-[#dc2626] bg-[#fef2f2] text-[#991b1b] hover:bg-[#fee2e2]'
          } ${className}`}
        >
          <AlertTriangle size={13} />
          Sign-in Error
        </button>
      );
    }

    return (
      <div
        className={`w-full space-y-2.5 rounded-xl border p-3.5 text-left ${
          isDark
            ? 'border-[#f87171]/40 bg-[#450a0a]/60 text-[#fecaca]'
            : 'border-[#dc2626]/40 bg-[#fef2f2] text-[#991b1b]'
        } ${className}`}
      >
        <div className="flex items-start gap-2 text-xs font-medium leading-relaxed">
          <AlertTriangle size={16} className="mt-0.5 shrink-0" />
          <span>
            {gisError ||
              'Google Sign-In load nahi ho saka. Internet ya ad-blocker check karke dobara koshish karein.'}
          </span>
        </div>
        <button
          type="button"
          onClick={retryLoadGis}
          className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#0f766e] px-3 py-2 text-xs font-bold text-[#ffffff] transition-colors hover:bg-[#115e59]"
        >
          <RefreshCw size={13} />
          Dobara Koshish Karein / Retry
        </button>
      </div>
    );
  }

  if (gisStatus === 'loading') {
    return (
      <div
        className={`inline-flex items-center justify-center gap-2 rounded-full border px-4 py-2 text-xs font-medium ${
          isDark
            ? 'border-[#3f3f63] bg-[#1e1e3a] text-[#cbd5e1]'
            : 'border-[#cbd5e1] bg-[#f1f5f9] text-[#334155]'
        } ${className}`}
      >
        <Loader2 size={14} className="animate-spin" />
        Loading...
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className={`inline-flex items-center justify-center ${className}`}
    />
  );
};

export default GoogleSignInButton;
