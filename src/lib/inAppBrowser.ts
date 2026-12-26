export type InAppBrowserName = 'Facebook' | 'Instagram' | 'TikTok' | null;

export const getInAppBrowserName = (): InAppBrowserName => {
  if (typeof navigator === 'undefined') return null;
  const ua = navigator.userAgent || '';

  if (/Instagram/i.test(ua)) return 'Instagram';
  if (/TikTok|musical_ly|BytedanceWebview|ByteLocale/i.test(ua)) return 'TikTok';
  if (/FBAN|FBAV|FB_IAB|FBIOS|Messenger/i.test(ua)) return 'Facebook';

  return null;
};

export const isInAppBrowser = (): boolean => getInAppBrowserName() !== null;

export const isAndroidDevice = (): boolean => {
  if (typeof navigator === 'undefined') return false;
  return /Android/i.test(navigator.userAgent || '');
};

export const getOpenInChromeUrl = (): string | null => {
  if (typeof window === 'undefined') return null;
  try {
    const parsed = new URL(window.location.href);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return null;
    }
    const scheme = parsed.protocol === 'http:' ? 'http' : 'https';
    const hostAndPath = `${parsed.host}${parsed.pathname}${parsed.search}${parsed.hash}`;
    const fallback = encodeURIComponent(parsed.href);
    return `intent://${hostAndPath}#Intent;scheme=${scheme};package=com.android.chrome;S.browser_fallback_url=${fallback};end`;
  } catch {
    return null;
  }
};
