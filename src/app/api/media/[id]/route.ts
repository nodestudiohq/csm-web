import { NextResponse } from 'next/server';
import { z } from 'zod';

import { prisma } from '@/lib/prisma';
import { deleteObject } from '@/lib/media/client';
import { Prisma } from '@/generated/prisma/client';
import { requireRole } from '@/lib/auth/guards';

type Context = {
    params: Promise<{
        id: string;
    }>;
};

const MAX_INT32 = 2_147_483_647;

const patchSchema = z
    .object({
        alt: z.string().trim().max(500, 'Alt text must be 500 characters or fewer.'),
    })
    .strict();

function respond(body: Record<string, unknown>, status = 200) {
    return NextResponse.json(body, {
        status,
        headers: { 'Cache-Control': 'no-store' },
    });
}

/** Strictly parses a positive 32-bit integer ID. Rejects "", "0", "1.5", "1e3", " 1", etc. */
function parseId(raw: string): number | null {
    if (!/^[1-9]\d{0,9}$/.test(raw)) return null;
    const value = Number(raw);
    return value <= MAX_INT32 ? value : null;
}

/** Returns an error response if the caller isn't allowed to manage media, otherwise null. */
type Authorized =
    | { ok: true; userId: number; role: 'ADMIN' | 'EDITOR' | 'AUTHOR' }
    | { ok: false; response: NextResponse };

// mediaId = null: actions that don't target one file (upload, list)
async function authorize(mediaId: number | null): Promise<Authorized> {
    const session = await requireRole(['ADMIN', 'AUTHOR', 'EDITOR']);
    if (!session?.user) {
        return { ok: false, response: respond({ message: 'Authentication required.' }, 401) };
    }

    const userId = Number(session.user.id);
    const role = session.user.role as 'ADMIN' | 'EDITOR' | 'AUTHOR';

    // ADMIN and EDITOR can manage every file
    if (role !== 'AUTHOR' || mediaId === null) return { ok: true, userId, role };

    // AUTHOR: only files they uploaded
    const media = await prisma.media.findUnique({
        where: { id: mediaId },
        select: { uploaderId: true },
    });

    // Same 404 for "missing" and "not yours", so authors can't probe other ids
    if (!media || media.uploaderId !== userId) {
        return { ok: false, response: respond({ message: 'Media not found.' }, 404) };
    }

    return { ok: true, userId, role };
}

function isPrismaError(error: unknown, code: string): error is Prisma.PrismaClientKnownRequestError {
    return error instanceof Prisma.PrismaClientKnownRequestError && error.code === code;
}

export async function DELETE(_request: Request, context: Context) {
    try {
        const { id } = await context.params;
        const mediaId = parseId(id);

        const denied = await authorize(mediaId);
        if (!denied.ok) return denied.response;

        if (mediaId === null) {
            return respond({ message: 'Invalid media ID.' }, 400);
        }

        // Delete the DB row first (atomic, returns the record, no find-then-delete race).
        // If the storage delete fails afterwards we are left with an orphaned object,
        // which is harmless and cleanable. The reverse would leave a DB row pointing
        // at a file that no longer exists (broken images in the UI).
        let deleted: { key: string };
        try {
            deleted = await prisma.media.delete({
                where: { id: mediaId },
                select: { key: true },
            });
        } catch (error) {
            if (isPrismaError(error, 'P2025')) {
                return respond({ message: 'Media not found.' }, 404);
            }
            if (isPrismaError(error, 'P2003')) {
                return respond({ message: 'Media is still in use and cannot be deleted.' }, 409);
            }
            throw error;
        }

        try {
            await deleteObject(deleted.key);
        } catch (error) {
            // The record is gone, so from the client's perspective the delete succeeded.
            // Log loudly so orphaned objects can be reconciled.
            console.error('[media:delete] Orphaned storage object', {
                mediaId,
                key: deleted.key,
                error,
            });
        }

        return respond({ success: true });
    } catch (error) {
        console.error('[media:delete] Unexpected error', error);
        return respond({ message: 'Unable to delete media.' }, 500);
    }
}

export async function PATCH(request: Request, context: Context) {
    try {
        const { id } = await context.params;
        const mediaId = parseId(id);

        const denied = await authorize(mediaId);
        if (!denied.ok) return denied.response;

        if (mediaId === null) {
            return respond({ message: 'Invalid media ID.' }, 400);
        }

        let body: unknown;
        try {
            body = await request.json();
        } catch {
            return respond({ message: 'Request body must be valid JSON.' }, 400);
        }

        const parsed = patchSchema.safeParse(body);
        if (!parsed.success) {
            return respond(
                {
                    message: 'Invalid request body.',
                    errors: parsed.error.flatten().fieldErrors,
                },
                422
            );
        }

        try {
            const media = await prisma.media.update({
                where: { id: mediaId },
                data: { alt: parsed.data.alt },
                select: { id: true, alt: true },
            });

            return respond({ success: true, media });
        } catch (error) {
            if (isPrismaError(error, 'P2025')) {
                return respond({ message: 'Media not found.' }, 404);
            }
            throw error;
        }
    } catch (error) {
        console.error('[media:patch] Unexpected error', error);
        return respond({ message: 'Unable to update media alt.' }, 500);
    }
}
