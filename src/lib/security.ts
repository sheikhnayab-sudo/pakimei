export const ADMIN_EMAIL = 'sheikhnayab@gmail.com';

export const PUBLIC_PHONE_PII_FIELDS = [
  'ownerName',
  'nicNumber',
  'address',
  'contactNumber',
  'whatsappNumber',
  'userEmail',
  'selfieImageUrl',
  'proofImageUrl',
] as const;

export function isVerifiedAdmin(
  user?: { email?: string | null; emailVerified?: boolean | null } | null
): boolean {
  return (
    Boolean(user) &&
    user?.emailVerified === true &&
    user?.email?.toLowerCase() === ADMIN_EMAIL
  );
}

export function isSafeHttpsUrl(url: unknown): url is string {
  if (typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function sanitizeOptionalHttpsUrl(url: unknown): string {
  if (typeof url !== 'string') return '';
  const trimmed = url.trim();
  if (!trimmed || trimmed === 'uploading') return '';
  return isSafeHttpsUrl(trimmed) && trimmed.length <= 500 ? trimmed : '';
}

export function maskImeiValue(imei?: string): string {
  if (!imei) return '●●●●●●●●●●●●●●●';
  if (imei.length < 5) return imei;
  return `${imei.substring(0, 2)}●●●●●●●●●●●${imei.substring(imei.length - 2)}`;
}
