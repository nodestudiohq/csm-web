'use server';

import { headers } from 'next/headers';
import { z } from 'zod';
import { env } from '@/env';
import { sendEmail } from '@/lib/email/send-email';
import { checkFormToken, claimFormToken, releaseFormToken } from '@/lib/form-token';

export type ContactState = {
    ok?: boolean;
    error?: string;
    fieldErrors?: Record<string, string[] | undefined>;
    values?: { name: string; email: string; subject: string; message: string };
};

const IP_WINDOW_MS = 60 * 60_000;
const IP_MAX = 3; // messages per IP per hour

// Strip line breaks so nobody can inject extra mail headers through name or subject
const oneLine = (v: string) => v.replace(/[\r\n\u2028\u2029]+/g, ' ').trim();

const schema = z.object({
    name: z.string().min(2, 'Please enter your name').max(80, 'Name is too long'),
    email: z.string().toLowerCase().email('Enter a valid email address').max(254),
    subject: z.string().min(3, 'Please add a subject').max(120, 'Subject is too long'),
    message: z.string().trim().min(10, 'Message is too short').max(3000, 'Message is too long (3000 characters max)'),
});

const esc = (s: string) =>
    s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

const ipHits = new Map<string, { count: number; resetAt: number }>();

function limited(ip: string) {
    const now = Date.now();
    if (ipHits.size > 5_000) for (const [k, v] of ipHits) if (v.resetAt <= now) ipHits.delete(k);
    let e = ipHits.get(ip);
    if (!e || e.resetAt <= now) {
        e = { count: 0, resetAt: now + IP_WINDOW_MS };
        ipHits.set(ip, e);
    }
    return ++e.count > IP_MAX;
}

// CSRF layer: browsers always send Origin on form posts. It must be our own site.
function sameOrigin(h: Headers) {
    const origin = h.get('origin');
    if (!origin) return false;
    try {
        return new URL(origin).host === new URL(env.APP_URL).host;
    } catch {
        return false;
    }
}

export async function sendContact(_prev: ContactState, fd: FormData): Promise<ContactState> {
    // Honeypot: real people never fill this. Pretend it worked so bots learn nothing.
    const trap = fd.get('website');
    if (typeof trap === 'string' && trap.trim() !== '') return { ok: true };

    const h = await headers();
    if (!sameOrigin(h)) return { error: 'This request could not be verified. Please reload the page and try again.' };

    const token = String(fd.get('token') ?? '');
    const check = checkFormToken(token);
    if (check === 'too-fast') return { error: 'That was very quick. Please wait a moment and press send again.' };
    if (check !== 'ok') return { error: 'This form has expired. Please reload the page and try again.' };

    const values = {
        name: oneLine(String(fd.get('name') ?? '')).slice(0, 80),
        email: oneLine(String(fd.get('email') ?? '')).slice(0, 254),
        subject: oneLine(String(fd.get('subject') ?? '')).slice(0, 120),
        message: String(fd.get('message') ?? '').slice(0, 3000),
    };

    const parsed = schema.safeParse(values);
    if (!parsed.success) return { fieldErrors: parsed.error.flatten().fieldErrors, values };
    const { name, email, subject, message } = parsed.data;

    const ip =
        h.get('cf-connecting-ip')?.trim() ||
        h.get('x-real-ip')?.trim() ||
        h.get('x-forwarded-for')?.split(',')[0].trim() ||
        'unknown';
    if (limited(ip)) return { error: 'You have sent several messages already. Please try again later.', values };

    // One token, one message (also stops a double click from sending twice)
    if (!claimFormToken(token)) return { error: 'This message was already sent.', values };

    try {
        await sendEmail({
            to: env.MAIL_FROM,
            replyTo: email,
            subject: `[Contact] ${subject}`,
            text: `From: ${name} <${email}>\nIP: ${ip}\n\n${message}`,
            html: `
<div style="font-family:Arial,sans-serif;max-width:560px;color:#0B1626">
  <h2 style="margin:0 0 12px">New message from the website</h2>
  <p style="margin:0 0 4px"><strong>Name:</strong> ${esc(name)}</p>
  <p style="margin:0 0 4px"><strong>Email:</strong> ${esc(email)}</p>
  <p style="margin:0 0 16px"><strong>Subject:</strong> ${esc(subject)}</p>
  <div style="border-left:3px solid #D62839;padding-left:12px;line-height:1.6">${esc(message).replace(/\n/g, '<br>')}</div>
  <p style="margin:20px 0 0;font-size:12px;color:#666">Sent from the contact form · IP ${esc(ip)}</p>
</div>`,
        });
        return { ok: true };
    } catch (err) {
        console.error('[contact]', err);
        releaseFormToken(token);
        return { error: 'We could not send your message. Please try again in a moment.', values };
    }
}
