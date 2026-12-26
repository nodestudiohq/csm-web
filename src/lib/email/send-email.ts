import { env } from '@/env';
import { transporter } from '@/lib/email/mailer';

type SendEmailOptions = {
    to: string;
    subject: string;
    html: string;
    text?: string;
    replyTo?: string;
};

export async function sendEmail({ to, subject, html, text, replyTo }: SendEmailOptions) {
    return transporter.sendMail({
        from: env.MAIL_FROM,
        replyTo: replyTo,
        to: to,
        subject: subject,
        text: text,
        html: html,
    });
}
