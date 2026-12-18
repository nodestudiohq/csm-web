'use server';

import { createHash } from 'node:crypto';
import { headers } from 'next/headers';
import { z } from 'zod';
import { env } from '@/env';

export type SubscribeState = {
    ok?: boolean;
    error?: string;
    email?: string; // echoed back so the input keeps its value after an error
};

const IP_WINDOW_MS = 60 * 60_000;
const IP_MAX = 5; // subscribe attempts per IP per hour

const emailSchema = z.string().trim().toLowerCase().email().max(254);

// In-memory limiter (per instance). Stops bots from burning your Mailchimp API quota and mailing strangers.
const ipHits = new Map<string, { count: number; resetAt: number }>();

function limited(ip: string) {
    const now = Date.now();
    if (ipHits.size > 5_000) {
        for (const [k, v] of ipHits) if (v.resetAt <= now) ipHits.delete(k);
    }
    let e = ipHits.get(ip);
    if (!e || e.resetAt <= now) {
        e = { count: 0, resetAt: now + IP_WINDOW_MS };
        ipHits.set(ip, e);
    }
    return ++e.count > IP_MAX;
}

async function clientIp() {
    const h = await headers();
    return (
        h.get('cf-connecting-ip')?.trim() ||
        h.get('x-real-ip')?.trim() ||
        h.get('x-forwarded-for')?.split(',')[0].trim() ||
        'unknown'
    );
}

export async function subscribe(_prev: SubscribeState, fd: FormData): Promise<SubscribeState> {
    // Honeypot: real users never fill this. Pretend it worked so bots learn nothing.
    const trap = fd.get('company');
    if (typeof trap === 'string' && trap.trim() !== '') return { ok: true };

    const raw = typeof fd.get('email') === 'string' ? (fd.get('email') as string) : '';
    const parsed = emailSchema.safeParse(raw);
    if (!parsed.success) return { error: 'Please enter a valid email address.', email: raw.slice(0, 254) };
    const email = parsed.data;

    if (limited(await clientIp())) {
        return { error: 'Too many attempts. Please try again later.', email };
    }

    const apiKey = env.MAILCHIMP_API_KEY;
    const listId = env.MAILCHIMP_LIST_ID;
    const dc = apiKey?.split('-')[1]; // data center, e.g. "us21"
    if (!apiKey || !listId || !dc) {
        console.error('[subscribe] MAILCHIMP_API_KEY or MAILCHIMP_LIST_ID is missing or malformed');
        return { error: 'Subscriptions are temporarily unavailable.', email };
    }

    // Mailchimp identifies a member by the MD5 of the lowercase email
    const hash = createHash('md5').update(email).digest('hex');

    try {
        // PUT = add or update. status_if_new only applies to NEW addresses, so existing
        // subscribed members are left untouched.
        const res = await fetch(`https://${dc}.api.mailchimp.com/3.0/lists/${listId}/members/${hash}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                Authorization: `Basic ${apiKey}`,
            },
            body: JSON.stringify({
                email_address: email,
                status_if_new: 'pending', // pending = Mailchimp emails the confirmation link
                tags: ['website'],
            }),
            signal: AbortSignal.timeout(8_000),
            cache: 'no-store',
        });

        if (res.ok) return { ok: true, email };
        const body = (await res.json().catch(() => ({}))) as { title?: string; detail?: string };
        console.error('[subscribe] Mailchimp', res.status, body.title, body.detail);

        if (body.title === 'Invalid Resource') {
            // Mailchimp rejects fake or role-based addresses
            return { error: 'Please use a different email address.', email };
        }
        if (body.title === 'Member In Compliance State' || body.title === 'Forgotten Email Not Subscribed') {
            // Previously unsubscribed or deleted: the API is not allowed to re-add them
            return {
                error: 'We can’t re-subscribe this address automatically. Please contact us and we’ll help.',
                email,
            };
        }
        return { error: 'Something went wrong. Please try again in a moment.', email };
    } catch (err) {
        console.error('[subscribe]', err);
        return { error: 'Something went wrong. Please try again in a moment.', email };
    }
}
