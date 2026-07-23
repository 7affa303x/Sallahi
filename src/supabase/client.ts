import { createClient } from '@supabase/supabase-js';
import type { Database } from '@/types/supabase';

/**
 * Normalize project URL from env.
 * Common misconfig: pasting the REST endpoint (`…/rest/v1`) which breaks OAuth
 * (`…/rest/v1/auth/v1/...`). Always keep the project origin only.
 */
export function normalizeSupabaseUrl(raw: string): string {
  const trimmed = (raw || '').trim();
  if (!trimmed) return '';
  try {
    const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    const url = new URL(withProtocol);
    // Drop accidental API path suffixes from dashboard copy-paste.
    url.pathname = '';
    url.search = '';
    url.hash = '';
    return url.origin;
  } catch {
    return trimmed.replace(/\/+$/, '').replace(/\/(rest|auth|storage|functions)\/v1$/i, '');
  }
}

const supabaseUrl = normalizeSupabaseUrl(import.meta.env.VITE_SUPABASE_URL || '');
const supabaseKey = (import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim();

export const isSupabaseConfigured = (): boolean => {
  if (!supabaseUrl.startsWith('http') || supabaseUrl.length < 20 || supabaseKey.length < 20) {
    return false;
  }
  if (supabaseUrl.includes('your-project') || supabaseUrl.includes('placeholder')) {
    return false;
  }
  if (supabaseKey.includes('your_') || supabaseKey === 'placeholder') {
    return false;
  }
  return true;
};

export const isDeveloperMode = (() => {
  if (!import.meta.env.DEV) return false;
  try {
    return typeof window !== 'undefined' && window.localStorage?.getItem('sallahi_dev_mode') === 'true';
  } catch {
    return false;
  }
})();

export function toggleDeveloperMode() {
  if (!import.meta.env.DEV) return;
  try {
    const current = localStorage.getItem('sallahi_dev_mode') === 'true';
    localStorage.setItem('sallahi_dev_mode', (!current).toString());
    window.location.reload();
  } catch {
    // ignore
  }
}

export const supabase = isSupabaseConfigured()
  ? createClient<Database>(supabaseUrl, supabaseKey, {
      auth: {
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: true,
        flowType: 'pkce',
      },
    })
  : createClient<Database>('https://placeholder.supabase.co', 'placeholder', {
      auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
    });

/** @deprecated Use table names directly from Database types instead */
export const TABLES = {
  PROFILES: 'profiles',
  PROFESSIONALS: 'professionals',
  SERVICES: 'services',
  BOOKINGS: 'bookings',
  REVIEWS: 'reviews',
  FAVORITES: 'favorites',
  AVAILABILITY_SCHEDULES: 'availability_schedules',
  AVAILABILITY_EXCEPTIONS: 'availability_exceptions',
  PORTFOLIO_ITEMS: 'portfolio_items',
  CONVERSATIONS: 'conversations',
  CONVERSATION_MEMBERS: 'conversation_members',
  MESSAGES: 'messages',
  NOTIFICATIONS: 'notifications',
  FORUM_CATEGORIES: 'forum_categories',
  FORUM_POSTS: 'forum_posts',
  FORUM_COMMENTS: 'forum_comments',
  FORUM_LIKES: 'forum_likes',
  FORUM_REPORTS: 'forum_reports',
} as const;

export const STORAGE = {
  AVATARS: 'avatars',
  COVERS: 'covers',
  PORTFOLIO: 'portfolio',
  REVIEWS: 'review-images',
  FORUM: 'forum-images',
  ID_CARDS: 'id-cards',
  PAYMENT_RECEIPTS: 'payment-receipts',
} as const;

export default supabase;
