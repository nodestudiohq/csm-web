const escapeHtml = (s: string) =>
    s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

type Params = { name: string; siteTitle: string; link: string; minutes: number };

/** Returns { subject, html, text }, ready to pass to sendEmail(). */
export function passwordResetEmail({ name, siteTitle, link, minutes }: Params) {
    const subject = `Reset your password · ${siteTitle}`;

    const text = [
        `Hi ${name},`,
        '',
        `Use this link to choose a new one (it works for ${minutes} minutes):`,
        '',
        link,
        '',
        "If you weren't expecting this, you can ignore this email. Your password won't change.",
    ].join('\n');

    const html = `
<div style="font-family:system-ui,-apple-system,Segoe UI,sans-serif;max-width:480px;margin:0 auto;padding:24px;color:#171717">
  <p>Hi ${escapeHtml(name)},</p>
  <p>An administrator asked to reset your password on <strong>${escapeHtml(siteTitle)}</strong>.</p>
  <p><a href="${escapeHtml(link)}" style="display:inline-block;background:#171717;color:#fff;text-decoration:none;padding:10px 18px;border-radius:8px">Choose a new password</a></p>
  <p style="font-size:13px;color:#525252">This link works for ${minutes} minutes. If the button doesn't work, copy this address into your browser:<br>${escapeHtml(link)}</p>
  <p style="font-size:13px;color:#525252">If you weren't expecting this, you can ignore this email. Your password won't change.</p>
</div>`.trim();

    return { subject, html, text };
}
