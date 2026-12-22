import type { Prisma } from '@/generated/prisma/client';
import { prisma } from '@/lib/prisma';
import { PAGE_SIZE, type MediaFilter, type MediaItem } from './constants';

type Params = {
    q: string;
    type: MediaFilter;
    page: number;
    userId?: number; // set for authors: they only see their own files
};

export async function getMediaPage({ q, type, page, userId }: Params) {
    const where: Prisma.MediaWhereInput = {
        ...(userId ? { uploaderId: userId } : {}),
        ...(q ? { OR: [{ fileName: { contains: q } }, { alt: { contains: q } }] } : {}),
        ...(type === 'image' ? { mimeType: { startsWith: 'image/' } } : {}),
        ...(type === 'document' ? { NOT: { mimeType: { startsWith: 'image/' } } } : {}),
    };

    const [items, total] = await Promise.all([
        prisma.media.findMany({
            where,
            orderBy: { createdAt: 'desc' },
            skip: (page - 1) * PAGE_SIZE,
            take: PAGE_SIZE,
        }),
        prisma.media.count({ where }),
    ]);

    return { items, total };
}
