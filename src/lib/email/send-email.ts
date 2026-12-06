import { transporter } from '@/lib/email/mailer';

type SendEmailOptions = {
    to: string;
    subject: string;
    html: string;
    text?: string;
};

export async function sendEmail({ to, subject, html, text }: SendEmailOptions) {
    return transporter.sendMail({
        from: process.env.MAIL_FROM,
        to,
        subject,
        text,
        html,
    });
}
