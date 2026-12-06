import bcrypt from 'bcryptjs';
import { CredentialsSignin } from 'next-auth';
import { prisma } from '@/lib/prisma';
import { getClientIp, logAudit } from '@/lib/audit';
import { loginSchema } from '@/lib/auth/schema';
import { AccountLockedError, InvalidCredentialsError, ServerError, TooManyAttemptsError } from '@/lib/auth/errors';
import { env } from '@/env';
import { sendEmail } from '../email/send-email';
import { accountLockedTemplate } from '../email/templates/account-locked';
import { generateToken, hashToken } from './password';

const MAX_FAILED_ATTEMPTS = 1; // per account
const LOCK_MINUTES = 15;
const IP_WINDOW_MINUTES = 15;
const MAX_FAILURES_PER_IP = 20;

// used to equalise timing when the account doesn't exist
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', 10);

export async function authorizeCredentials(raw: unknown, request: Request) {
    const parsed = loginSchema.safeParse(raw);
    if (!parsed.success) throw new InvalidCredentialsError();

    const { email, password } = parsed.data;
    const ip = getClientIp(request.headers);

    try {
        // 1) Per-IP throttle (no email here: the target address is attacker-controlled)
        const recentFailures = await prisma.audit.count({
            where: {
                type: 'LOGIN',
                ip,
                message: { startsWith: 'Failed login' },
                createdAt: { gte: new Date(Date.now() - IP_WINDOW_MINUTES * 60_000) },
            },
        });
        if (recentFailures >= MAX_FAILURES_PER_IP) throw new TooManyAttemptsError();

        // 2) Look up the user
        const user = await prisma.user.findUnique({ where: { email: email }, include: { photo: true } });

        if (!user) {
            await bcrypt.compare(password, DUMMY_HASH);
            await logAudit({ type: 'LOGIN', message: 'Failed login: unknown account', ip });
            throw new InvalidCredentialsError();
        }

        // 3) Temporary lock (skip the password check while locked; no new email here)
        if (user.lockedUntil && user.lockedUntil > new Date()) {
            await logAudit({ type: 'LOGIN', message: 'Failed login: account locked', ip, userId: user.id });
            throw new AccountLockedError();
        }

        // 4) Verify password
        const valid = await bcrypt.compare(password, user?.password!);

        if (!valid) {
            const { loginAttempt } = await prisma.user.update({
                where: { id: user.id },
                data: { loginAttempt: { increment: 1 } },
                select: { loginAttempt: true },
            });

            if (loginAttempt >= MAX_FAILED_ATTEMPTS) {
                const token = generateToken();
                const hashedToken = hashToken(token);
                await prisma.user.update({
                    where: { id: user.id },
                    data: {
                        loginAttempt: 0,
                        lockedUntil: new Date(Date.now() + env.RETRY_TTL),
                        hash: hashedToken,
                        hashExpiry: new Date(Date.now() + env.RETRY_TTL),
                    },
                });
                await logAudit({
                    type: 'LOGIN',
                    message: `Failed login: account locked for ${LOCK_MINUTES} minutes`,
                    ip,
                    userId: user.id,
                });

                // sent once, at the moment the lock is applied, to the account owner
                const unlockUrl = `${env.APP_URL}/auth/activation?token=${token}`;

                await sendEmail({
                    to: user.email!,
                    ...accountLockedTemplate({ name: user.name, unlockUrl }),
                });
                throw new AccountLockedError();
            }

            await logAudit({ type: 'LOGIN', message: 'Failed login: wrong password', ip, userId: user.id });
            throw new InvalidCredentialsError();
        }
        // 5) Success
        await prisma.user.update({
            where: { id: user.id },
            data: { loginAttempt: 0, lockedUntil: null, lastLogin: new Date() },
        });
        await logAudit({ type: 'LOGIN', message: 'Login success', ip, userId: user.id });

        return {
            id: String(user.id),
            name: user.name,
            email: user.email,
            image: user.photo?.thumbUrl,
            role: user.role,
        };
    } catch (error) {
        if (error instanceof CredentialsSignin) throw error;
        // console.error('[auth] authorize failed');
        throw new ServerError();
    }
}
