import React, { useState } from 'react';
import { ExternalLink, Copy, Check, AlertTriangle, X } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import {
  getInAppBrowserName,
  getOpenInChromeUrl,
  isAndroidDevice,
} from '../lib/inAppBrowser';

interface InAppBrowserNoticeProps {
  onDismiss?: () => void;
  variant?: 'banner' | 'modal';
}

export const InAppBrowserNotice: React.FC<InAppBrowserNoticeProps> = ({
  onDismiss,
  variant = 'banner',
}) => {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const [copied, setCopied] = useState(false);

  const browserName = getInAppBrowserName();
  if (!browserName) return null;

  const isAndroid = isAndroidDevice();
  const chromeUrl = isAndroid ? getOpenInChromeUrl() : null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard unavailable in restricted webview
    }
  };

  if (variant === 'modal') {
    return (
      <div
        className="fixed inset-0 z-[140] flex items-center justify-center p-4"
        role="dialog"
        aria-modal="true"
      >
        <div
          className={`absolute inset-0 backdrop-blur-sm ${
            isDark ? 'bg-black/75' : 'bg-slate-900/55'
          }`}
          onClick={onDismiss}
        />
        <div
          className={`relative z-10 w-full max-w-md rounded-3xl border p-6 shadow-2xl ${
            isDark
              ? 'border-amber-400/35 bg-[#141236] text-slate-100'
              : 'border-amber-300 bg-white text-slate-900'
          }`}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5 text-amber-500">
              <AlertTriangle size={22} className="shrink-0" />
              <h3 className="text-lg font-black">Chrome mein kholein</h3>
            </div>
            {onDismiss && (
              <button
                type="button"
                onClick={onDismiss}
                aria-label="Close"
                className={`rounded-full p-1.5 transition-colors ${
                  isDark
                    ? 'text-slate-300 hover:bg-white/10'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <X size={18} />
              </button>
            )}
          </div>

          <p
            className={`mt-3 text-sm leading-relaxed ${
              isDark ? 'text-slate-200' : 'text-slate-700'
            }`}
          >
            {browserName} browser ke andar Google login aksar fail ho jata hai.
            Behtar hai ke is page ko <strong>Chrome</strong> mein khol kar login karein.
          </p>

          <div className="mt-5 flex flex-col gap-2.5">
            {chromeUrl && (
              <a
                href={chromeUrl}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-pak-teal px-5 py-3 text-sm font-black uppercase tracking-wide text-white shadow-lg transition-all hover:brightness-110"
              >
                <ExternalLink size={16} />
                Open in Chrome
              </a>
            )}
            <button
              type="button"
              onClick={handleCopy}
              className={`flex w-full items-center justify-center gap-2 rounded-2xl border px-5 py-3 text-sm font-bold transition-colors ${
                isDark
                  ? 'border-white/15 bg-white/10 text-slate-100 hover:bg-white/15'
                  : 'border-slate-300 bg-slate-100 text-slate-800 hover:bg-slate-200'
              }`}
            >
              {copied ? <Check size={16} /> : <Copy size={16} />}
              {copied ? 'Link copy ho gaya!' : 'Link copy karke Chrome mein kholein'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 pt-3 sm:px-6 lg:px-8">
      <div
        className={`flex flex-col gap-3 rounded-2xl border px-4 py-3 sm:flex-row sm:items-center sm:justify-between ${
          isDark
            ? 'border-amber-400/35 bg-amber-500/15 text-amber-100'
            : 'border-amber-400/60 bg-amber-50 text-amber-950'
        }`}
      >
        <div className="flex items-start gap-2.5 text-xs leading-relaxed sm:text-sm">
          <AlertTriangle
            size={18}
            className={`mt-0.5 shrink-0 ${
              isDark ? 'text-amber-300' : 'text-amber-600'
            }`}
          />
          <p className="font-medium">
            Aap {browserName} ke andar yeh page dekh rahe hain. Google login ke liye
            isay <strong>Chrome</strong> mein kholein.
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {chromeUrl ? (
            <a
              href={chromeUrl}
              className="inline-flex items-center gap-1.5 rounded-xl bg-pak-teal px-4 py-2 text-xs font-black uppercase tracking-wider text-white transition-all hover:brightness-110"
            >
              <ExternalLink size={14} />
              Open in Chrome
            </a>
          ) : (
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 rounded-xl bg-pak-teal px-4 py-2 text-xs font-black uppercase tracking-wider text-white transition-all hover:brightness-110"
            >
              {copied ? <Check size={14} /> : <Copy size={14} />}
              {copied ? 'Copied' : 'Copy Link'}
            </button>
          )}
          {onDismiss && (
            <button
              type="button"
              onClick={onDismiss}
              aria-label="Dismiss"
              className={`rounded-lg p-1.5 transition-colors ${
                isDark
                  ? 'text-amber-200 hover:bg-white/10'
                  : 'text-amber-800 hover:bg-amber-200/60'
              }`}
            >
              <X size={16} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

const InAppBrowserBanner: React.FC = () => {
  const [dismissed, setDismissed] = useState(false);

  if (dismissed || !getInAppBrowserName()) return null;

  return (
    <InAppBrowserNotice
      variant="banner"
      onDismiss={() => setDismissed(true)}
    />
  );
};

export default InAppBrowserBanner;
