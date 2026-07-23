/** Canonical public site URL — Vercel production until a custom domain is owned. */

const DEFAULT_SITE_URL = 'https://sallahi.vercel.app';

export function getSiteUrl(): string {
  const fromEnv = (import.meta.env.VITE_SITE_URL as string | undefined)?.trim() || '';
  const raw = (fromEnv || DEFAULT_SITE_URL).replace(/\/$/, '');
  try {
    const url = new URL(raw.startsWith('http') ? raw : `https://${raw}`);
    return url.origin;
  } catch {
    return DEFAULT_SITE_URL;
  }
}

export function absoluteUrl(path = '/'): string {
  const base = getSiteUrl();
  if (!path || path === '/') return `${base}/`;
  return `${base}${path.startsWith('/') ? path : `/${path}`}`;
}

export const SITE_BRAND = {
  nameAr: 'حلاقي',
  nameEn: 'Sallahi',
  supportEmail: 'support@sallahi.app',
  defaultDomain: 'sallahi.vercel.app',
} as const;
