/** Canonical auth redirect — avoid stale traps while allowing current preview testing. */

import { absoluteUrl, getSiteUrl } from '@/lib/siteUrl';
import type { ScreenName, TabName } from '@/types';

function isLocalHost(hostname: string): boolean {
  return hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '::1';
}

/**
 * Ephemeral Vercel *preview* hosts (git/branch deployments), not the stable
 * production alias `sallahi.vercel.app`.
 */
function isEphemeralVercelPreview(hostname: string): boolean {
  if (!hostname.endsWith('.vercel.app')) return false;
  // Branch / PR previews: project-git-<branch>-<team>.vercel.app
  if (hostname.includes('-git-')) return true;
  // Hashed deployment URLs: sallahi-<hash>-souf303x.vercel.app
  if (/^[a-z0-9-]+-[a-z0-9]{6,}-[a-z0-9-]+\.vercel\.app$/i.test(hostname)) return true;
  return false;
}

/** Stable production host while no custom domain is configured. */
function isProductionVercelAlias(hostname: string): boolean {
  return hostname === 'sallahi.vercel.app';
}

/** Post-OAuth / post-login screens that may be restored from sessionStorage. */
const SAFE_AUTH_REDIRECT_SCREENS = new Set<ScreenName>([
  'home',
  'barber-detail',
  'booking-flow',
  'post-detail',
  'messages',
  'notifications',
  'ai-advisor',
  'ai-hub-tool',
  'ai-listing-tools',
  'store-detail',
  'product-detail',
  'seller-dashboard',
  'marketplace-analytics',
  'payment-success',
]);

const SAFE_AUTH_REDIRECT_TABS = new Set<TabName>([
  'booking',
  'forum',
  'ai-hub',
  'marketplace',
  'profile',
  'appointments',
  'camera',
]);

export function isSafeAuthRedirectScreen(screen: unknown): screen is ScreenName {
  return typeof screen === 'string' && SAFE_AUTH_REDIRECT_SCREENS.has(screen as ScreenName);
}

export function isSafeAuthRedirectTab(tab: unknown): tab is TabName {
  return typeof tab === 'string' && SAFE_AUTH_REDIRECT_TABS.has(tab as TabName);
}

export function sanitizeAuthRedirectIntent(raw: unknown): {
  screen?: ScreenName;
  params?: Record<string, unknown>;
} | null {
  if (!raw || typeof raw !== 'object') return null;
  const intent = raw as { screen?: unknown; params?: unknown };
  const screen = isSafeAuthRedirectScreen(intent.screen) ? intent.screen : undefined;
  const params =
    intent.params && typeof intent.params === 'object' && !Array.isArray(intent.params)
      ? { ...(intent.params as Record<string, unknown>) }
      : undefined;
  if (params && !isSafeAuthRedirectTab(params.redirectTab)) {
    delete params.redirectTab;
  }
  if (params?.redirectScreen && !isSafeAuthRedirectScreen(params.redirectScreen)) {
    delete params.redirectScreen;
  }
  if (!screen && !params) return null;
  return { screen, params };
}

/**
 * OAuth / magic-link / password-reset redirect target.
 * - localhost → current origin
 * - ephemeral Vercel preview → current preview (allow-listed in Supabase)
 * - sallahi.vercel.app → stay (production until a custom domain is owned)
 * - www.sallahi.app → apex when custom domain exists
 * - otherwise → getSiteUrl() (defaults to https://sallahi.vercel.app)
 */
export function getAuthRedirectUrl(path = '/'): string {
  if (typeof window !== 'undefined') {
    const host = window.location.hostname;
    const normalized = path.startsWith('/') ? path : `/${path}`;
    const pathPart = normalized === '/' ? '/' : normalized;

    if (host === 'www.sallahi.app') {
      return `https://sallahi.app${pathPart}`;
    }
    if (isLocalHost(host) || isEphemeralVercelPreview(host) || isProductionVercelAlias(host)) {
      return `${window.location.origin}${pathPart}`;
    }
    if (host === 'sallahi.app') {
      return `https://sallahi.app${pathPart}`;
    }
  }
  return absoluteUrl(path);
}

export function getCanonicalOrigin(): string {
  if (typeof window !== 'undefined') {
    const host = window.location.hostname;
    if (host === 'www.sallahi.app') return 'https://sallahi.app';
    if (isLocalHost(host) || isEphemeralVercelPreview(host) || isProductionVercelAlias(host)) {
      return window.location.origin;
    }
    if (host === 'sallahi.app') return 'https://sallahi.app';
  }
  return getSiteUrl();
}

/** True when URL carries Supabase/OAuth callback params that must be consumed before any reload. */
export function isOAuthCallbackUrl(href = typeof window !== 'undefined' ? window.location.href : ''): boolean {
  try {
    const url = new URL(href);
    if (url.searchParams.has('code') || url.searchParams.has('error')) return true;
    const hash = url.hash || '';
    return hash.includes('access_token=') || hash.includes('type=recovery');
  } catch {
    return false;
  }
}

/** Strip Supabase/OAuth error query params and return a user-facing message if any. */
export function consumeAuthUrlError(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const url = new URL(window.location.href);
    const err = url.searchParams.get('error');
    const desc = url.searchParams.get('error_description') || url.searchParams.get('error_code');
    if (!err && !desc) return null;

    url.searchParams.delete('error');
    url.searchParams.delete('error_code');
    url.searchParams.delete('error_description');
    url.searchParams.delete('state');
    url.searchParams.delete('sallahi_refresh');
    window.history.replaceState(window.history.state, '', `${url.pathname}${url.search}${url.hash}`);

    if (err === 'server_error' || desc?.includes('server_error')) {
      return 'تعذر إكمال تسجيل الدخول من المزوّد. حاول مرة أخرى أو سجّل بالبريد.';
    }
    if (err === 'access_denied') {
      return 'تم إلغاء تسجيل الدخول.';
    }
    return desc ? decodeURIComponent(desc.replace(/\+/g, ' ')) : 'فشل تسجيل الدخول.';
  } catch {
    return null;
  }
}

/**
 * After Supabase has consumed OAuth callback params into a session,
 * strip them from the address bar so tokens/codes are not left visible.
 */
export function stripOAuthCallbackFromUrl(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const url = new URL(window.location.href);
    const hash = url.hash || '';
    const hadHashAuth = hash.includes('access_token=') || hash.includes('type=recovery');
    const hadQueryAuth = url.searchParams.has('code')
      || url.searchParams.has('state')
      || url.searchParams.has('error')
      || url.searchParams.has('error_code')
      || url.searchParams.has('error_description');

    if (!hadHashAuth && !hadQueryAuth) return false;

    url.hash = '';
    url.searchParams.delete('code');
    url.searchParams.delete('state');
    url.searchParams.delete('error');
    url.searchParams.delete('error_code');
    url.searchParams.delete('error_description');
    url.searchParams.delete('sallahi_refresh');
    window.history.replaceState(
      window.history.state,
      '',
      `${url.pathname}${url.search}`,
    );
    return true;
  } catch {
    return false;
  }
}

/** @deprecated Use stripOAuthCallbackFromUrl */
export function stripAuthHashFromUrl(): boolean {
  return stripOAuthCallbackFromUrl();
}
