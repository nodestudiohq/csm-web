import 'server-only';

import { cacheLife, cacheTag } from 'next/cache';
import { prisma } from '@/lib/prisma';
import { TagRow } from '@/app/(admin)/admin/tags/schema';

export async function getTags(): Promise<TagRow[]> {
    'use cache';

    cacheLife('minutes');
    cacheTag('tags');

    const tags = await prisma.tag.findMany({
        orderBy: { name: 'asc' },
        select: {
            id: true,
            name: true,
            slug: true,
            description: true,
            _count: {
                select: { postTags: true },
            },
        },
    });

    return tags.map((tag) => ({
        id: tag.id,
        name: tag.name,
        slug: tag.slug,
        description: tag.description,
        postCount: tag._count.postTags,
    }));
}
