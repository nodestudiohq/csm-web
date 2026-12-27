import 'server-only';

const MERGE_TAG = /\*\|[^|]*\|\*/g; // Mailchimp merge tags such as *|UNSUB|*

const escapeHtml = (s: string) =>
    s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

export const fmtLong = (d: Date) =>
    d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

// There is no stored title, so the date is the title everywhere
export const newsletterTitle = (d: Date) => `Newsletter – ${fmtLong(d)}`;

// Public display only; the stored HTML is never changed.
// Fills the subject tag, blanks other merge tags, and makes every link open in a new tab.
export function prepareForEmbed(html: string, title: string) {
    const body = html.replace(/\*\|MC:SUBJECT\|\*/gi, escapeHtml(title)).replace(MERGE_TAG, '');
    const base = '<base target="_blank">';

    if (/<head[^>]*>/i.test(body)) return body.replace(/<head[^>]*>/i, (m) => `${m}${base}`);
    return `<!doctype html><html><head><meta charset="utf-8">${base}</head><body>${body}</body></html>`;
}
