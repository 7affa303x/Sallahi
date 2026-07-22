import { describe, expect, it } from 'vitest';
import { absoluteUrl, getSiteUrl } from '@/lib/siteUrl';

describe('siteUrl', () => {
  it('defaults to sallahi.app custom domain', () => {
    expect(getSiteUrl()).toBe('https://sallahi.app');
    expect(absoluteUrl('/sitemap.xml')).toBe('https://sallahi.app/sitemap.xml');
  });
});
