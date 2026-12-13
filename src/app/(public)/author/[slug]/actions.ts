import { prisma } from '@/lib/prisma';
import { Prisma, PostStatus, PostType } from '@/generated/prisma/client';
import { connection } from 'next/server';
import { Article } from '@/types/article.type';
import { Author } from '@/types/author.type';

export const AUTHOR_PAGE_SIZE = 12; // multiple of 2 and 3 so grid rows fill evenly

const livePosts: Prisma.PostWhereInput = { type: PostType.POST, status: PostStatus.PUBLISHED };

const postSelect = {
    slug: true,
    title: true,
    summary: true,
    readingTime: true,
    metaTitle: true,
    metaDescription: true,
    createdAt: true,
    image: { select: { url: true, thumbUrl: true } },
    categories: {
        orderBy: { createdAt: 'asc' },
        take: 1,
        select: { category: { select: { name: true, slug: true } } },
    },
    authors: {
        orderBy: { sortOrder: 'asc' },
        select: {
            user: {
                select: {
                    name: true,
                    slug: true,
                    photo: { select: { url: true, thumbUrl: true } },
                },
            },
        },
    },
} satisfies Prisma.PostSelect;

type Row = Prisma.PostGetPayload<{ select: typeof postSelect }>;

function toArticle(p: Row): Article {
    return {
        slug: p.slug,
        title: p.title,
        summary: p.summary ?? undefined,
        readMinutes: p.readingTime ?? 1,
        meta: {
            title: p.metaTitle ?? p.title,
            description: p.metaDescription ?? '',
        },
        image: p.image ? { url: p.image.url, thumbnail: p.image.thumbUrl ?? undefined } : undefined,
        categories: p.categories.map(({ category }) => ({
            name: category.name,
            slug: category.slug,
        })),
        authors: p.authors.map(({ user }) => ({
            name: user.name,
            slug: user.slug,
            photo: user.photo ? { url: user.photo.url, thumbnail: user.photo.thumbUrl ?? undefined } : undefined,
        })),
        createdAt: p.createdAt.toISOString(),
    };
}

export type ArticlePage = {
    articles: Article[];
    total: number;
    page: number;
    pageSize: number;
    totalPages: number;
};

export function parsePage(raw?: string) {
    const n = Number.parseInt(raw ?? '1', 10);
    return Number.isFinite(n) && n > 0 ? n : 1;
}

export async function getAuthor(slug: string): Promise<Author | null> {
    await connection();
    const authorRow = await prisma.user.findUnique({ where: { slug }, include: { photo: true } });

    return authorRow
        ? {
              name: authorRow.name,
              slug: authorRow.slug,
              photo: authorRow.photo
                  ? {
                        url: authorRow.photo.url,
                        thumbnail: authorRow.photo.thumbUrl ?? undefined,
                    }
                  : undefined,
          }
        : null;
}

export async function getArticlesByAuthor(
    slug: string,
    { page = 1, pageSize = AUTHOR_PAGE_SIZE }: { page?: number; pageSize?: number } = {}
): Promise<ArticlePage> {
    await connection();

    const safePage = Math.max(1, Math.floor(page));
    const where: Prisma.PostWhereInput = {
        ...livePosts,
        authors: { some: { user: { slug } } },
    };

    const [total, posts] = await prisma.$transaction([
        prisma.post.count({ where }),
        prisma.post.findMany({
            where,
            orderBy: [{ id: 'desc' }],
            skip: (safePage - 1) * pageSize,
            take: pageSize,
            select: postSelect,
        }),
    ]);

    return {
        articles: posts.map(toArticle),
        total,
        page: safePage,
        pageSize,
        totalPages: Math.max(1, Math.ceil(total / pageSize)),
    };
}
