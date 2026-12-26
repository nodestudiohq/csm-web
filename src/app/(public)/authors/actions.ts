import 'server-only';
import { connection } from 'next/server';
import { prisma } from '@/lib/prisma';
import { PostStatus, PostType, Prisma } from '@/generated/prisma/client';

export const AUTHORS_PAGE_SIZE = 12; // multiple of 2 and 3 so grid rows fill evenly

export type AuthorItem = {
    name: string;
    slug: string;
    bio?: string;
    photo?: { url: string; thumbnail?: string };
    articleCount: number;
};

export type AuthorPage = {
    authors: AuthorItem[];
    total: number;
    page: number;
    pageSize: number;
    totalPages: number;
};

// Only articles that are live on the site count
const livePost = { type: PostType.POST, status: PostStatus.PUBLISHED } satisfies Prisma.PostWhereInput;

export async function getAuthorsPage({
    page = 1,
    pageSize = AUTHORS_PAGE_SIZE,
}: { page?: number; pageSize?: number } = {}): Promise<AuthorPage> {
    await connection();

    const safePage = Math.max(1, Math.floor(page));
    // Staff who never published anything are not listed
    const where: Prisma.UserWhereInput = { postAuthors: { some: { post: livePost } } };

    const [total, rows] = await prisma.$transaction([
        prisma.user.count({ where }),
        prisma.user.findMany({
            where,
            orderBy: [{ name: 'asc' }, { id: 'asc' }],
            skip: (safePage - 1) * pageSize,
            take: pageSize,
            // email, role and password are never selected
            select: {
                name: true,
                slug: true,
                bio: true,
                photo: { select: { url: true, thumbUrl: true } },
                _count: { select: { postAuthors: { where: { post: livePost } } } },
            },
        }),
    ]);

    return {
        authors: rows.map((u) => ({
            name: u.name,
            slug: u.slug,
            bio: u.bio ?? undefined,
            photo: u.photo ? { url: u.photo.url, thumbnail: u.photo.thumbUrl ?? undefined } : undefined,
            articleCount: u._count.postAuthors,
        })),
        total,
        page: safePage,
        pageSize,
        totalPages: Math.max(1, Math.ceil(total / pageSize)),
    };
}
