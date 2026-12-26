import 'server-only';
import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { env } from '@/env';

const MIN_AGE_MS = 3_000; // faster than this is a bot, not a person
const MAX_AGE_MS = 2 * 60 * 60_000; // token valid for 2 hours

// Signed with a server secret, so another site cannot forge one.
// "contact-form:" keeps these signatures from being valid for anything else.
const sign = (payload: string) =>
    createHmac('sha256', env.AUTH_SECRET).update(`contact-form:${payload}`).digest('base64url');

export function issueFormToken(): string {
    const payload = `${Date.now()}.${randomBytes(8).toString('base64url')}`;
    return `${payload}.${sign(payload)}`;
}

function parse(token: string) {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const [ts, nonce, sig] = parts;
    const issuedAt = Number(ts);
    if (!Number.isInteger(issuedAt) || !nonce || !sig) return null;

    const expected = Buffer.from(sign(`${ts}.${nonce}`));
    const given = Buffer.from(sig);
    if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;

    return { issuedAt, nonce };
}

export type TokenCheck = 'ok' | 'invalid' | 'too-fast' | 'expired';

// Does not use the token up, so a visitor who fixes a typo can submit again
export function checkFormToken(token: string): TokenCheck {
    const p = parse(token);
    if (!p) return 'invalid';
    const age = Date.now() - p.issuedAt;
    if (age < 0) return 'invalid';
    if (age < MIN_AGE_MS) return 'too-fast';
    if (age > MAX_AGE_MS) return 'expired';
    return 'ok';
}

// Single use: the same token cannot send two messages (in-memory, per instance)
const used = new Map<string, number>();

export function claimFormToken(token: string): boolean {
    const p = parse(token);
    if (!p || used.has(p.nonce)) return false;

    const now = Date.now();
    if (used.size > 5_000) for (const [k, exp] of used) if (exp <= now) used.delete(k);

    used.set(p.nonce, p.issuedAt + MAX_AGE_MS);
    return true;
}

// If sending fails, give the token back so the visitor can retry
export function releaseFormToken(token: string) {
    const p = parse(token);
    if (p) used.delete(p.nonce);
}
