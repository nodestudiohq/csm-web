import 'server-only';
import { createHash } from 'node:crypto';
import { UAParser } from 'ua-parser-js';
import { isbot } from 'isbot';
import geoip from 'geoip-lite';
import { prisma } from '@/lib/prisma';
import { DeviceType, Prisma } from '@/generated/prisma/client';

const FLUSH_SIZE = 50;
const FLUSH_MS = 5_000;
const MAX_BUFFER = 5_000; // if the DB is down, drop instead of growing forever

const buffer: Prisma.VisitorCreateManyInput[] = [];
let timer: ReturnType<typeof setTimeout> | null = null;
let flushing = false;

export type TrackInput = {
    path: string;
    search?: string | null; // e.g. req.nextUrl.search -> "?utm_source=x"
    ip: string;
    userAgent: string;
    referrer: string | null;
    host: string;
    country?: string | null; // e.g. from cf-ipcountry when behind Cloudflare
};

// ---------- helpers ----------

function visitorHash(ip: string, ua: string) {
    const day = new Date().toISOString().slice(0, 10); // salt rotates daily (UTC)
    return createHash('sha256').update(`${process.env.ANALYTICS_SALT}:${day}:${ip}:${ua}`).digest('hex');
}

function cut(v: string | null | undefined, max: number) {
    return v ? v.slice(0, max) : null;
}

function parseReferrerHost(referrer: string | null, host: string) {
    if (!referrer) return null;
    try {
        const u = new URL(referrer);
        if (u.host === host) return null; // internal navigation
        return cut(u.hostname.replace(/^www\./, ''), 255);
    } catch {
        return null;
    }
}

function parseUtmSource(search: string | null | undefined) {
    // lowercased so "Google" and "google" group together
    return cut(new URLSearchParams(search ?? '').get('utm_source')?.trim().toLowerCase(), 255);
}

function deviceOf(type: string | undefined, bot: boolean): DeviceType {
    if (bot) return DeviceType.UNKNOWN;
    if (type === 'mobile') return DeviceType.MOBILE;
    if (type === 'tablet') return DeviceType.TABLET;
    return DeviceType.DESKTOP; // ua-parser leaves desktop undefined
}

function validCountry(v: string | null | undefined) {
    const c = v?.toUpperCase();
    return c && /^[A-Z]{2}$/.test(c) && c !== 'XX' ? c : null;
}

// ---------- public API ----------

export function track(input: TrackInput) {
    if (buffer.length >= MAX_BUFFER) return;

    const bot = isbot(input.userAgent);
    const ua = new UAParser(input.userAgent).getResult();

    buffer.push({
        ip: input.ip && input.ip !== 'unknown' ? input.ip.slice(0, 64) : null,
        path: input.path.slice(0, 255),
        visitorHash: visitorHash(input.ip, input.userAgent),
        country: validCountry(input.country),
        region: null, // filled from GeoIP at flush time
        city: null,
        utmSource: parseUtmSource(input.search),
        referrerHost: parseReferrerHost(input.referrer, input.host),
        device: deviceOf(ua.device.type, bot),
        browser: cut(ua.browser.name, 64),
        os: cut(ua.os.name, 64),
        isBot: bot,
    });

    if (buffer.length >= FLUSH_SIZE) {
        void flush();
    } else if (!timer) {
        timer = setTimeout(() => void flush(), FLUSH_MS);
        timer.unref?.();
    }
}

export async function flush() {
    if (timer) {
        clearTimeout(timer);
        timer = null;
    }
    if (flushing || buffer.length === 0) return;
    flushing = true;

    const batch = buffer.splice(0, buffer.length);
    try {
        for (const row of batch) {
            if (!row.ip) continue;
            try {
                const r = geoip.lookup(row.ip); // null for private or unknown IPs
                if (!r) continue;
                // a country header (Cloudflare) wins; geoip-lite fills whatever is missing
                row.country = row.country ?? validCountry(r.country);
                row.region = cut(r.region, 100); // region code, e.g. "WB", not a full name
                row.city = cut(r.city, 100);
            } catch {
                // invalid IP: leave geo empty
            }
        }

        await prisma.visitor.createMany({ data: batch });
    } catch (err) {
        console.error('[analytics] flush failed, dropped', batch.length, 'rows', err);
    } finally {
        flushing = false;
    }
}

// ---------- flush on deploy/stop so buffered rows aren't lost ----------

const g = globalThis as { __analyticsShutdown?: boolean };
if (!g.__analyticsShutdown) {
    g.__analyticsShutdown = true;
    for (const sig of ['SIGTERM', 'SIGINT'] as const) {
        process.once(sig, () => {
            void flush().finally(() => process.exit(0));
        });
    }
}
