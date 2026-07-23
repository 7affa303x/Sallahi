import { describe, expect, it } from 'vitest';
import { absoluteUrl, getSiteUrl } from '@/lib/siteUrl';

describe('siteUrl', () => {
  it('defaults to sallahi.vercel.app until a custom domain is owned', () => {
    expect(getSiteUrl()).toBe('https://sallahi.vercel.app');
    expect(absoluteUrl('/sitemap.xml')).toBe('https://sallahi.vercel.app/sitemap.xml');
  });
});
