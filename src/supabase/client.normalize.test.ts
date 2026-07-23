import { describe, expect, it } from 'vitest';
import { normalizeSupabaseUrl } from '@/supabase/client';

describe('normalizeSupabaseUrl', () => {
  it('keeps a clean project origin', () => {
    expect(normalizeSupabaseUrl('https://dtwchczssfjhjrumsgvf.supabase.co')).toBe(
      'https://dtwchczssfjhjrumsgvf.supabase.co',
    );
  });

  it('strips accidental /rest/v1 suffix that breaks OAuth', () => {
    expect(normalizeSupabaseUrl('https://dtwchczssfjhjrumsgvf.supabase.co/rest/v1/')).toBe(
      'https://dtwchczssfjhjrumsgvf.supabase.co',
    );
  });

  it('strips /auth/v1 and query fragments', () => {
    expect(normalizeSupabaseUrl('https://example.supabase.co/auth/v1?x=1')).toBe(
      'https://example.supabase.co',
    );
  });
});
