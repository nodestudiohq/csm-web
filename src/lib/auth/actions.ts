'use server';

import { redirect } from 'next/navigation';
import { headers } from 'next/headers';
import { forgotPasswordSchema, resetPasswordSchema } from '@/lib/auth/schema';
import { prisma } from '../prisma';
import { generateToken, hashPassword, hashToken } from './password';
import { env } from '@/env';
import { getSettings } from '../settings/queries';
import { sendEmail } from '../email/send-email';
import { passwordResetEmail } from '../email/templates/password-reset';
import { logAudit } from '../audit';

export type ForgotState =
    | { status: 'idle' }
    | { status: 'error'; email: string; message?: string; fieldErrors?: { email?: string } }
    | { status: 'success'; email: string };

export type NewPasswordState =
    | { status: 'idle' }
    | {
          status: 'error';
          message?: string;
          tokenInvalid?: boolean;
          fieldErrors?: { password?: string; confirmPassword?: string };
      };

export type ActivateState = { status: 'idle' } | { status: 'error'; message: string; tokenInvalid?: boolean };

async function getClientIp(): Promise<string | undefined> {
    const headersList = await headers();

    return (
        headersList.get('x-forwarded-for')?.split(',')[0]?.trim() || headersList.get('x-real-ip')?.trim() || undefined
    );
}

export async function requestPasswordReset(_prev: ForgotState, formData: FormData): Promise<ForgotState> {
    const raw = String(formData.get('email') ?? '');

    const parsed = forgotPasswordSchema.safeParse({ email: raw });

    if (!parsed.success) {
        return {
            status: 'error',
            email: raw,
            fieldErrors: {
                email: parsed.error.issues[0]?.message,
            },
        };
    }

    const { email } = parsed.data;
    const ip = await getClientIp();

    try {
        const user = await prisma.user.findUnique({
            where: { email },
        });

        if (user) {
            const token = generateToken();

            await prisma.user.update({
                where: { id: user.id },
                data: {
                    hash: hashToken(token),
                    hashExpiry: new Date(Date.now() + env.RETRY_TTL),
                },
            });

            await logAudit({
                type: 'INFO',
                message: 'RESET: Password reset requested',
                ip: ip ?? 'Server Action',
                userId: user.id,
            });

            const url = `${env.APP_URL}/auth/reset-password?token=${token}`;

            const { siteTitle } = await getSettings();

            await sendEmail({
                to: email,
                ...passwordResetEmail({
                    name: user.name,
                    siteTitle,
                    link: url,
                    minutes: env.RETRY_TTL,
                }),
            });
        }
    } catch (err) {
        console.error('[reset-password] request failed', err);

        return {
            status: 'error',
            email,
            message: 'Something went wrong. Please try again.',
        };
    }

    return {
        status: 'success',
        email,
    };
}

export async function resetPassword(_prev: NewPasswordState, formData: FormData): Promise<NewPasswordState> {
    const parsed = resetPasswordSchema.safeParse({
        token: String(formData.get('token') ?? ''),
        password: String(formData.get('password') ?? ''),
        confirmPassword: String(formData.get('confirmPassword') ?? ''),
    });

    if (!parsed.success) {
        const fieldErrors: {
            password?: string;
            confirmPassword?: string;
        } = {};

        let tokenInvalid = false;

        for (const issue of parsed.error.issues) {
            const key = issue.path[0];

            if (key === 'token') {
                tokenInvalid = true;
            } else if ((key === 'password' || key === 'confirmPassword') && !fieldErrors[key]) {
                fieldErrors[key] = issue.message;
            }
        }

        return {
            status: 'error',
            fieldErrors,
            tokenInvalid,
        };
    }

    const { token, password } = parsed.data;
    const ip = await getClientIp();

    try {
        const tokenHash = hashToken(token);

        const user = await prisma.user.findFirst({
            where: {
                hash: tokenHash,
                hashExpiry: {
                    gte: new Date(),
                },
            },
            select: {
                id: true,
            },
        });

        if (!user) {
            return {
                status: 'error',
                tokenInvalid: true,
                message: "We couldn't update your password. Request a new link and try again.",
            };
        }

        const hashedPassword = await hashPassword(password);

        await prisma.user.update({
            where: { id: user.id },
            data: {
                password: hashedPassword,
                hash: null,
                hashExpiry: null,
                loginAttempt: 0,
                lockedUntil: null,
            },
        });

        await logAudit({
            type: 'INFO',
            message: 'RESET: Password reset successfully',
            ip: ip ?? 'Server Action',
            userId: user.id,
        });

        // TODO: also revoke existing sessions
        // e.g. bump a `passwordChangedAt` and check it in the JWT callback.
    } catch (err) {
        console.error('[reset-password] reset failed', err);

        return {
            status: 'error',
            tokenInvalid: true,
            message: "We couldn't update your password. Request a new link and try again.",
        };
    }

    redirect('/auth/login?reset=1');
}

export async function isTokenValid(token: string): Promise<boolean> {
    try {
        const hash = hashToken(token);
        const user = await prisma.user.findFirst({
            where: {
                hash: hash,
                hashExpiry: {
                    gte: new Date(Date.now()),
                },
            },
            select: {
                id: true,
            },
        });

        return user !== null;
    } catch {
        return false;
    }
}

export async function activateAccount(_prev: ActivateState, formData: FormData): Promise<ActivateState> {
    const token = String(formData.get('token') ?? '');

    if (token.length < 20) {
        return {
            status: 'error',
            tokenInvalid: true,
            message: 'This activation link is invalid.',
        };
    }

    try {
        const hash = hashToken(token);

        const user = await prisma.user.findFirst({
            where: {
                hash,
                hashExpiry: {
                    gte: new Date(),
                },
            },
            select: {
                id: true,
            },
        });

        if (!user) {
            return {
                status: 'error',
                tokenInvalid: true,
                message: "We couldn't activate your account. Request a new link and try again.",
            };
        }

        await prisma.user.update({
            where: { id: user.id },
            data: {
                hash: null,
                hashExpiry: null,
                loginAttempt: 0,
                lockedUntil: null,
            },
        });

        await logAudit({
            type: 'INFO',
            message: 'ACCOUNT: Activated successfully',
            ip: (await getClientIp()) ?? 'Server Action',
            userId: user.id,
        });
    } catch (err) {
        console.error('[activation] failed', err);

        return {
            status: 'error',
            tokenInvalid: true,
            message: "We couldn't activate your account. Request a new link and try again.",
        };
    }

    redirect('/auth/login?activated=1');
}
