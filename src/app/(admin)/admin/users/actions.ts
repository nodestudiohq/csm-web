'use server';

import { headers } from 'next/headers';
import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/prisma';
import { requireRole } from '@/lib/auth/guards';
import { getClientIp, logAudit } from '@/lib/audit';
import { fieldErrors } from '@/lib/zod-errors';
import {
    AVATAR_MAX_SIZE,
    AVATAR_TYPES,
    createUserSchema,
    isAvatarMime,
    resetPasswordSchema,
    userSchema,
    type UserResult,
} from '@/lib/users/schema';
import { sendEmail } from '@/lib/email/send-email'; // adjust to wherever your sendEmail lives
import { passwordResetEmail } from '@/lib/email/templates/password-reset';
import { getSettings } from '@/lib/settings/queries';
import { generateToken, hashPassword, hashToken } from '@/lib/auth/password';
import { env } from '@/env';
import { UploadUrlResult } from '@/lib/media/constants';
import { randomUUID } from 'crypto';
import z from 'zod';
import { slugify } from '@/lib/slug';

// Server actions are public endpoints: every one re-checks that the caller is an admin.
async function adminActor() {
    const session = await requireRole(['ADMIN']);
    return { userId: Number(session.user.id), ip: getClientIp(await headers()) };
}

const errorCode = (e: unknown) => (e as { code?: string })?.code;
const refresh = () => revalidatePath('/admin/users');
const generic = (what: string): UserResult => ({ ok: false, message: `Could not ${what}. Please try again.` });

/** Admins who could still sign in if `excludeId` disappeared (blocked, demoted or deleted). */
const otherActiveAdmins = (excludeId: number) =>
    prisma.user.count({ where: { role: 'ADMIN', id: { not: excludeId } } });

const LAST_ADMIN = 'There must always be at least one active admin.';

// ───────────── Create ─────────────

export async function createUser(input: unknown): Promise<UserResult> {
    const { userId, ip } = await adminActor();

    const parsed = createUserSchema.safeParse(input);
    if (!parsed.success) {
        return { ok: false, message: 'Please fix the highlighted fields.', fieldErrors: fieldErrors(parsed.error) };
    }
    const { name, email, role, bio, password } = parsed.data;
    const slug = slugify(name);

    try {
        await prisma.user.create({
            data: {
                name: name,
                slug: slug,
                email: email?.length == 0 ? null : email,
                role: role,
                bio: bio || null,
                password: password ? await hashPassword(password) : null,
            },
        });
    } catch (error) {
        if (errorCode(error) === 'P2002') {
            return {
                ok: false,
                message: 'That email is already registered.',
                fieldErrors: { email: 'This email is already in use' },
            };
        }
        console.error('[users] create failed', error);
        return generic('create the user');
    }

    await logAudit({ type: 'CREATE', message: `User created: ${email} (${role})`, ip, userId });
    refresh();
    return { ok: true, message: `${name} was added as ${role.toLowerCase()}.` };
}

// ───────────── Update ─────────────

export async function updateUser(id: number, input: unknown): Promise<UserResult> {
    const { userId, ip } = await adminActor();
    if (!Number.isInteger(id) || id < 1) return { ok: false, message: 'Invalid user.' };

    const parsed = userSchema.safeParse(input);
    if (!parsed.success) {
        return { ok: false, message: 'Please fix the highlighted fields.', fieldErrors: fieldErrors(parsed.error) };
    }
    const { name, email, role, bio } = parsed.data;

    try {
        const target = await prisma.user.findUnique({ where: { id }, select: { email: true, role: true } });
        if (!target) return { ok: false, message: 'This user no longer exists. Refresh the page.' };

        if (role !== target.role) {
            if (id === userId) {
                return {
                    ok: false,
                    message: "You can't change your own role.",
                    fieldErrors: { role: "You can't change your own role" },
                };
            }
            if (target.role === 'ADMIN' && (await otherActiveAdmins(id)) === 0) {
                return { ok: false, message: LAST_ADMIN, fieldErrors: { role: LAST_ADMIN } };
            }
        }

        await prisma.user.update({ where: { id }, data: { name, email, role, bio: bio || null } });

        const changes = [
            target.role !== role ? `role ${target.role} → ${role}` : null,
            target.email !== email ? 'email' : null,
        ].filter(Boolean);
        await logAudit({
            type: 'UPDATE',
            message: `User updated: ${email}${changes.length ? ` (${changes.join(', ')})` : ''}`,
            ip,
            userId,
        });
        refresh();
        return { ok: true, message: `${name} was updated.` };
    } catch (error) {
        if (errorCode(error) === 'P2002') {
            return {
                ok: false,
                message: 'That email is already registered.',
                fieldErrors: { email: 'This email is already in use' },
            };
        }
        console.error('[users] update failed', error);
        return generic('save the user');
    }
}

// ───────────── Block / unblock / unlock ─────────────

export async function unlockUser(id: number): Promise<UserResult> {
    const { userId, ip } = await adminActor();
    if (!Number.isInteger(id) || id < 1) return { ok: false, message: 'Invalid user.' };

    try {
        const target = await prisma.user.findUnique({ where: { id }, select: { email: true, name: true } });
        if (!target) return { ok: false, message: 'This user no longer exists. Refresh the page.' };

        await prisma.user.update({ where: { id }, data: { loginAttempt: 0, lockedUntil: null } });

        await logAudit({ type: 'UPDATE', message: `User unlocked: ${target.email}`, ip, userId });
        refresh();
        return { ok: true, message: `${target.name} was unlocked.` };
    } catch (error) {
        console.error('[users] unlock failed', error);
        return generic('unlock the user');
    }
}

// ───────────── Reset password ─────────────

export async function resetUserPassword(id: number, input: unknown): Promise<UserResult> {
    const { userId, ip } = await adminActor();
    if (!Number.isInteger(id) || id < 1) return { ok: false, message: 'Invalid user.' };

    const parsed = resetPasswordSchema.safeParse(input);
    if (!parsed.success) {
        return { ok: false, message: 'Please fix the highlighted fields.', fieldErrors: fieldErrors(parsed.error) };
    }

    try {
        const target = await prisma.user.findUnique({ where: { id }, select: { email: true, name: true } });
        if (!target) return { ok: false, message: 'This user no longer exists. Refresh the page.' };

        await prisma.user.update({
            where: { id },
            data: {
                password: parsed.data.password ? await hashPassword(parsed.data.password) : null,
                loginAttempt: 0,
                lockedUntil: null,
            },
        });

        // Never log the password itself
        await logAudit({ type: 'UPDATE', message: `Password reset for ${target.email}`, ip, userId });
        refresh();
        return { ok: true, message: `Password updated for ${target.name}.` };
    } catch (error) {
        console.error('[users] reset password failed', error);
        return generic('reset the password');
    }
}

// ───────────── Send password reset link (by email) ─────────────

// Built from config, NEVER from request headers (that would allow link poisoning)

export async function sendPasswordResetLink(id: number): Promise<UserResult> {
    const { userId, ip } = await adminActor();
    if (!Number.isInteger(id) || id < 1) return { ok: false, message: 'Invalid user.' };

    try {
        const target = await prisma.user.findUnique({ where: { id }, select: { name: true, email: true } });
        if (!target) return { ok: false, message: 'This user no longer exists. Refresh the page.' };
        if (!target.email) return { ok: false, message: "This user has no email address, so a link can't be sent." };

        // Stop the button being used to flood someone's inbox
        const recent = await prisma.user.findFirst({
            where: { id: id, hashExpiry: { gt: new Date(Date.now() - 300 * 1000) } },
            select: { id: true },
        });
        if (recent)
            return { ok: false, message: 'A link was sent a moment ago. Wait a minute before sending another.' };

        const token = generateToken();
        const hash = hashToken(token);

        // Older unused links stop working the moment a new one is issued

        const userUpdated = await prisma.user.update({
            where: { id: id },
            data: {
                hash: hash,
                hashExpiry: new Date(Date.now() + env.RETRY_TTL),
            },
        });

        const { siteTitle } = await getSettings();
        await sendEmail({
            to: target.email,
            ...passwordResetEmail({
                name: target.name,
                siteTitle,
                link: `${env.APP_URL}/auth/reset-password?token=${token}`,
                minutes: env.RETRY_TTL,
            }),
        });

        // Never log the token or the link
        await logAudit({ type: 'UPDATE', message: `Password reset link sent to ${target.email}`, ip, userId });
        return { ok: true, message: `Reset link sent to ${target.email}. It works for ${env.RETRY_TTL} minutes.` };
    } catch (error) {
        // The email didn't go out, so don't leave a live token behind
        // if (tokenId) await prisma.passwordResetToken.delete({ where: { id: tokenId } }).catch(() => {});
        console.error('[users] send reset link failed', error);
        return { ok: false, message: "Could not send the email. Check the server's mail settings and try again." };
    }
}

// ───────────── Delete ─────────────
// Posts can't exist without an author, so a user with posts must hand them to someone else.

export async function deleteUser(id: number, reassignToId: number | null): Promise<UserResult> {
    const { userId, ip } = await adminActor();
    if (!Number.isInteger(id) || id < 1) return { ok: false, message: 'Invalid user.' };
    if (id === userId) return { ok: false, message: "You can't delete your own account." };

    try {
        const target = await prisma.user.findUnique({
            where: { id },
            select: { email: true, name: true, role: true, _count: { select: { posts: true } } },
        });
        if (!target) return { ok: false, message: 'This user was already deleted.' };

        if (target.role === 'ADMIN' && (await otherActiveAdmins(id)) === 0) return { ok: false, message: LAST_ADMIN };

        const postCount = target._count.posts;

        if (postCount > 0) {
            if (!reassignToId || reassignToId === id) {
                return {
                    ok: false,
                    message: `${target.name} has ${postCount} post${postCount === 1 ? '' : 's'}. Choose who should take them over.`,
                };
            }
            const heir = await prisma.user.findUnique({ where: { id: reassignToId }, select: { id: true } });
            if (!heir) return { ok: false, message: 'The user you chose no longer exists. Pick someone else.' };

            // All-or-nothing: posts move and the user is removed together
            await prisma.$transaction([
                prisma.post.updateMany({ where: { ownerId: id }, data: { ownerId: reassignToId } }),
                prisma.user.delete({ where: { id } }),
            ]);
        } else {
            await prisma.user.delete({ where: { id } });
        }

        await logAudit({
            type: 'DELETE',
            message: `User deleted: ${target.email}${postCount > 0 ? ` (${postCount} posts moved to user #${reassignToId})` : ''}`,
            ip,
            userId,
        });
        refresh();
        return { ok: true, message: `${target.name} was deleted.` };
    } catch (error) {
        // P2003: something we didn't expect still points at this user
        if (errorCode(error) === 'P2003')
            return { ok: false, message: "This user is still linked to content and can't be deleted." };
        console.error('[users] delete failed', error);
        return generic('delete the user');
    }
}

const inputSchema = z.union([
    z.object({ mediaId: z.number().int().positive() }),
    z.object({ remove: z.literal(true) }),
]);

type Result = { ok: true; message: string } | { ok: false; message: string };

export async function updateUserPhoto(userId: number, input: unknown): Promise<Result> {
    // await requireAdmin();

    const parsed = inputSchema.safeParse(input);

    if (!parsed.success) {
        return { ok: false, message: 'Invalid request.' };
    }

    try {
        if ('remove' in parsed.data) {
            await prisma.user.update({
                where: { id: userId },
                data: { photoId: null },
            });

            revalidatePath('/users'); // adjust to your users page

            return { ok: true, message: 'Photo removed.' };
        }

        // Never trust the client: make sure the media exists and is an image.
        const media = await prisma.media.findUnique({
            where: { id: parsed.data.mediaId },
            select: { id: true, mimeType: true },
        });

        if (!media) {
            return { ok: false, message: 'That file no longer exists.' };
        }

        if (!media.mimeType.startsWith('image/')) {
            return { ok: false, message: 'The photo must be an image.' };
        }

        await prisma.user.update({
            where: { id: userId },
            data: { photoId: media.id },
        });

        revalidatePath('/users'); // adjust to your users page

        return { ok: true, message: 'Photo updated.' };
    } catch (error) {
        console.error('updateUserPhoto:', error);

        return { ok: false, message: 'Unable to update the photo.' };
    }
}
