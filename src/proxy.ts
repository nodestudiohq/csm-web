import { NextResponse, type NextFetchEvent, type NextRequest } from 'next/server';
import { auth } from '@/lib/auth/auth';
import { track } from '@/lib/analytics/track';
import { getMaintenance } from '@/lib/maintenance';

// Paths that keep working in maintenance mode. Adjust to your login route(s).
const EXEMPT = ['/admin', '/auth', '/login', '/api/auth', '/maintenance'];

function isExempt(path: string) {
    if (/\.[a-z0-9]+$/i.test(path)) return true; // files in /public (logo, images, fonts)
    return EXEMPT.some((p) => path === p || path.startsWith(`${p}/`));
}

const WINDOW_MS = 60_000;
const MAX_REQUESTS = 120;
const MAX_TRACKED_IPS = 10_000;

type Entry = { count: number; resetAt: number };
const hits = new Map<string, Entry>();

// Behind your own nginx: it must overwrite these headers from $remote_addr.
// Behind Cloudflare: cf-connecting-ip is the real client IP.
function getIp(req: NextRequest): string {
    const h = req.headers;
    const cf = h.get('cf-connecting-ip');
    if (cf) return cf.trim();
    const real = h.get('x-real-ip');
    if (real) return real.trim();
    const xff = h.get('x-forwarded-for');
    if (xff) return xff.split(',')[0].trim();
    return 'unknown';
}

function isPageView(req: NextRequest) {
    if (req.method !== 'GET') return false;
    const h = req.headers;
    if (h.get('next-router-prefetch') || h.get('purpose') === 'prefetch') return false;
    const p = req.nextUrl.pathname;
    if (p.startsWith('/api/') || p.startsWith('/admin') || p === '/login') return false; // don't track internal pages
    return (h.get('accept') ?? '').includes('text/html') || h.get('rsc') === '1';
}

function sweep(now: number) {
    for (const [key, e] of hits) {
        if (e.resetAt <= now) hits.delete(key);
    }
    if (hits.size > MAX_TRACKED_IPS) {
        const excess = hits.size - MAX_TRACKED_IPS;
        let i = 0;
        for (const key of hits.keys()) {
            if (i++ >= excess) break;
            hits.delete(key);
        }
    }
}

export async function proxy(req: NextRequest, event: NextFetchEvent) {
    const now = Date.now();
    const ip = getIp(req);

    if (hits.size > MAX_TRACKED_IPS / 2) sweep(now);

    let entry = hits.get(ip);
    if (!entry || entry.resetAt <= now) {
        entry = { count: 0, resetAt: now + WINDOW_MS };
        hits.set(ip, entry);
    }
    entry.count++;

    if (entry.count > MAX_REQUESTS) {
        return new NextResponse('Too many requests', {
            status: 429,
            headers: {
                'Retry-After': String(Math.ceil((entry.resetAt - now) / 1000)),
                'X-RateLimit-Limit': String(MAX_REQUESTS),
                'X-RateLimit-Remaining': '0',
            },
        });
    }

    const path = req.nextUrl.pathname;

    if (!isExempt(path) && (await getMaintenance()).on) {
        const headers = { 'Retry-After': '3600', 'Cache-Control': 'no-store' };

        // API calls and form/server-action POSTs get a plain 503
        if (path.startsWith('/api/') || (req.method !== 'GET' && req.method !== 'HEAD')) {
            return NextResponse.json({ message: 'The site is down for maintenance.' }, { status: 503, headers });
        }

        // Pages: show /maintenance under the original URL, with a 503 status
        const url = req.nextUrl.clone();
        url.pathname = '/maintenance';
        url.search = '';
        const res = NextResponse.rewrite(url, { status: 503 });
        for (const [k, v] of Object.entries(headers)) res.headers.set(k, v);
        return res;
    }

    // Runs the `authorized` callback from auth.config.ts (redirects to /login etc.)
    const res = ((await (auth as any)(req, event)) as Response | undefined) ?? NextResponse.next();

    res.headers.set('X-RateLimit-Limit', String(MAX_REQUESTS));
    res.headers.set('X-RateLimit-Remaining', String(Math.max(0, MAX_REQUESTS - entry.count)));

    // Only log requests that actually rendered (not auth redirects)
    if (res.status < 300 && isPageView(req)) {
        const h = req.headers;
        track({
            path: req.nextUrl.pathname,
            ip,
            userAgent: h.get('user-agent') ?? '',
            referrer: h.get('referer'),
            host: req.nextUrl.host,
            country: h.get('cf-ipcountry'), // only present behind Cloudflare; MaxMind fills the rest
        });
    }

    return res;
}

export const config = {
    // skip static assets and the image optimizer so page loads don't burn the budget
    matcher: ['/((?!_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml).*)'],
};
