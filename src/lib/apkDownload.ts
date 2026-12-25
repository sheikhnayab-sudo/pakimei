export const APK_DOWNLOAD_URL =
  'https://github.com/sheikhnayab-sudo/pakimei/releases/latest/download/PakIMEI.apk';

const ANDROID_APP_SESSION_KEY = 'pakimei_is_android_app';
let inAndroidAppMemory = false;

const isAndroidAppSession = (): boolean => {
  if (inAndroidAppMemory) return true;

  if (typeof document !== 'undefined' && document.referrer.startsWith('android-app://')) {
    inAndroidAppMemory = true;
    try {
      window.sessionStorage.setItem(ANDROID_APP_SESSION_KEY, '1');
    } catch {
      // Ignore storage errors; in-memory flag remains active for this session
    }
    return true;
  }

  try {
    if (typeof window !== 'undefined' && window.sessionStorage.getItem(ANDROID_APP_SESSION_KEY) === '1') {
      inAndroidAppMemory = true;
      return true;
    }
  } catch {
    // Ignore storage errors
  }

  return false;
};

export const shouldShowApkDownload = (): boolean => {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return false;
  }

  if (/iPhone/i.test(navigator.userAgent)) {
    return false;
  }

  const isStandalone =
    (typeof window.matchMedia === 'function' &&
      window.matchMedia('(display-mode: standalone)').matches) ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;

  if (isStandalone) {
    return false;
  }

  if (isAndroidAppSession()) {
    return false;
  }

  return true;
};
