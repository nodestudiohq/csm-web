'use client';

import { useSyncExternalStore } from 'react';

export type Consent = { preferences: boolean; media: boolean };

const COOKIE = 'cm_consent';
const CHANGE = 'cm:consent-change';
export const OPEN_EVENT = 'cm:consent-open';
const MAX_AGE = 60 * 60 * 24 * 180; // 6 months, then the banner asks again

function rawCookie(): string {
    const hit = document.cookie.split('; ').find((c) => c.startsWith(`${COOKIE}=`));
    return hit ? hit.slice(COOKIE.length + 1) : '';
}

function parse(raw: string): Consent | null {
    if (!raw) return null;
    try {
        const c = JSON.parse(decodeURIComponent(raw));
        return { preferences: c.preferences === true, media: c.media === true };
    } catch {
        return null;
    }
}

export function setConsent(c: Consent) {
    const secure = location.protocol === 'https:' ? '; Secure' : '';
    document.cookie = `${COOKIE}=${encodeURIComponent(JSON.stringify(c))}; Max-Age=${MAX_AGE}; Path=/; SameSite=Lax${secure}`;
    if (!c.preferences) {
        try {
            localStorage.removeItem('cm:commenter'); // withdrawing consent also deletes what was remembered
        } catch {}
    }
    window.dispatchEvent(new Event(CHANGE));
}

export const openConsentSettings = () => window.dispatchEvent(new Event(OPEN_EVENT));

function subscribe(cb: () => void) {
    window.addEventListener(CHANGE, cb);
    return () => window.removeEventListener(CHANGE, cb);
}

export function useConsent() {
    // null on the server and during hydration, so the banner never flashes for people who already chose
    const raw = useSyncExternalStore<string | null>(subscribe, rawCookie, () => null);
    return { ready: raw !== null, consent: raw ? parse(raw) : null };
}
