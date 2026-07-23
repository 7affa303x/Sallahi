import { afterEach, describe, expect, it, vi } from 'vitest';
import { getAuthRedirectUrl, getCanonicalOrigin, consumeAuthUrlError, stripOAuthCallbackFromUrl, isOAuthCallbackUrl } from '@/lib/authRedirect';

describe('authRedirect', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('keeps localhost origin for local development', () => {
    expect(getAuthRedirectUrl('/')).toMatch(/^http:\/\/localhost(?::\d+)?\/$/);
    expect(getCanonicalOrigin()).toMatch(/^http:\/\/localhost(?::\d+)?$/);
  });

  it('uses canonical site URL on production host', () => {
    vi.stubGlobal('window', {
      ...window,
      location: {
        ...window.location,
        hostname: 'sallahi.app',
        origin: 'https://sallahi.app',
        href: 'https://sallahi.app/',
        pathname: '/',
        search: '',
        hash: '',
      },
    });
    expect(getAuthRedirectUrl('/')).toBe('https://sallahi.app/');
    expect(getAuthRedirectUrl('/reset-password')).toBe('https://sallahi.app/reset-password');
    expect(getCanonicalOrigin()).toBe('https://sallahi.app');
  });

  it('canonicalizes www to apex so OAuth does not split hosts/SW', () => {
    vi.stubGlobal('window', {
      ...window,
      location: {
        ...window.location,
        hostname: 'www.sallahi.app',
        origin: 'https://www.sallahi.app',
        href: 'https://www.sallahi.app/',
        pathname: '/',
        search: '',
        hash: '',
      },
    });
    expect(getAuthRedirectUrl('/')).toBe('https://sallahi.app/');
    expect(getCanonicalOrigin()).toBe('https://sallahi.app');
  });

  it('keeps ephemeral vercel deployment preview for end-to-end login tests', () => {
    vi.stubGlobal('window', {
      ...window,
      location: {
        ...window.location,
        hostname: 'sallahi-8yj9ildjr-souf303x.vercel.app',
        origin: 'https://sallahi-8yj9ildjr-souf303x.vercel.app',
        href: 'https://sallahi-8yj9ildjr-souf303x.vercel.app/',
        pathname: '/',
        search: '',
        hash: '',
      },
      history: { ...window.history, state: null, replaceState: vi.fn() },
    });
    expect(getAuthRedirectUrl('/')).toBe('https://sallahi-8yj9ildjr-souf303x.vercel.app/');
    expect(getCanonicalOrigin()).toBe('https://sallahi-8yj9ildjr-souf303x.vercel.app');
  });

  it('keeps git-branch vercel preview origin', () => {
    vi.stubGlobal('window', {
      ...window,
      location: {
        ...window.location,
        hostname: 'sallahi-git-cursor-launch-hotfix-prod-93d3-souf303x.vercel.app',
        origin: 'https://sallahi-git-cursor-launch-hotfix-prod-93d3-souf303x.vercel.app',
        href: 'https://sallahi-git-cursor-launch-hotfix-prod-93d3-souf303x.vercel.app/',
        pathname: '/',
        search: '',
        hash: '',
      },
    });
    expect(getAuthRedirectUrl('/')).toBe(
      'https://sallahi-git-cursor-launch-hotfix-prod-93d3-souf303x.vercel.app/',
    );
  });

  it('keeps production vercel.app alias for OAuth until custom domain exists', () => {
    vi.stubGlobal('window', {
      ...window,
      location: {
        ...window.location,
        hostname: 'sallahi.vercel.app',
        origin: 'https://sallahi.vercel.app',
        href: 'https://sallahi.vercel.app/',
        pathname: '/',
        search: '',
        hash: '',
      },
    });
    expect(getAuthRedirectUrl('/')).toBe('https://sallahi.vercel.app/');
    expect(getCanonicalOrigin()).toBe('https://sallahi.vercel.app');
  });

  it('clears oauth error query params', () => {
    const replaceState = vi.fn();
    vi.stubGlobal('window', {
      ...window,
      location: {
        ...window.location,
        hostname: 'sallahi.app',
        origin: 'https://sallahi.app',
        href: 'https://sallahi.app/?error=server_error&error_description=Server%20error',
        pathname: '/',
        search: '?error=server_error&error_description=Server%20error',
        hash: '',
      },
      history: { ...window.history, state: null, replaceState },
    });
    expect(consumeAuthUrlError()).toMatch(/تسجيل الدخول/);
    expect(replaceState).toHaveBeenCalled();
  });

  it('detects oauth callback urls', () => {
    expect(isOAuthCallbackUrl('https://sallahi.app/?code=abc')).toBe(true);
    expect(isOAuthCallbackUrl('https://sallahi.app/#access_token=x')).toBe(true);
    expect(isOAuthCallbackUrl('https://sallahi.app/')).toBe(false);
  });

  it('strips access_token hash after session is applied', () => {
    const replaceState = vi.fn();
    vi.stubGlobal('window', {
      ...window,
      location: {
        ...window.location,
        hostname: 'sallahi.app',
        origin: 'https://sallahi.app',
        href: 'https://sallahi.app/#access_token=eyJhbGci&expires_in=3600&token_type=bearer',
        pathname: '/',
        search: '',
        hash: '#access_token=eyJhbGci&expires_in=3600&token_type=bearer',
      },
      history: { ...window.history, state: null, replaceState },
    });
    expect(stripOAuthCallbackFromUrl()).toBe(true);
    expect(replaceState).toHaveBeenCalledWith(null, '', '/');
  });

  it('strips pkce code query after session is applied', () => {
    const replaceState = vi.fn();
    vi.stubGlobal('window', {
      ...window,
      location: {
        ...window.location,
        hostname: 'sallahi.app',
        origin: 'https://sallahi.app',
        href: 'https://sallahi.app/?code=83cc9c62-902a-49ab-b123',
        pathname: '/',
        search: '?code=83cc9c62-902a-49ab-b123',
        hash: '',
      },
      history: { ...window.history, state: null, replaceState },
    });
    expect(stripOAuthCallbackFromUrl()).toBe(true);
    expect(replaceState).toHaveBeenCalledWith(null, '', '/');
  });

  it('leaves non-auth hashes alone', () => {
    const replaceState = vi.fn();
    vi.stubGlobal('window', {
      ...window,
      location: {
        ...window.location,
        hostname: 'sallahi.app',
        origin: 'https://sallahi.app',
        href: 'https://sallahi.app/#section',
        pathname: '/',
        search: '',
        hash: '#section',
      },
      history: { ...window.history, state: null, replaceState },
    });
    expect(stripOAuthCallbackFromUrl()).toBe(false);
    expect(replaceState).not.toHaveBeenCalled();
  });
});
