/**
 * Returns `url` only if it is a safe same-site path, otherwise `fallback`.
 * Blocks: external URLs, protocol-relative (//evil.com), backslash tricks,
 * and paths that would bounce straight back (/login, /api/*), which would
 * otherwise cause redirect loops.
 */
export function safeRedirect(url?: string | null, fallback = '/admin') {
    if (!url) return fallback;
    if (!url.startsWith('/') || url.startsWith('//') || url.includes('\\')) return fallback;

    const path = url.split(/[?#]/)[0];
    if (path === '/login' || path.startsWith('/login/') || path.startsWith('/api/')) return fallback;

    return url;
}
