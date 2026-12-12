import { prisma } from '@/lib/prisma';
import { slugify } from '@/lib/slug';
import { Prisma, PostStatus, PostType } from '@/generated/prisma/client';
import { connection } from 'next/server';
import { Category } from '@/types/category.type';
import { Article } from '@/types/article.type';

// What counts as "live on the site"; keep the topic count and the article list on the same rule
const livePosts: Prisma.PostWhereInput = { type: PostType.POST, status: PostStatus.PUBLISHED };

const postSelect = {
    slug: true,
    title: true,
    summary: true,
    readingTime: true,
    metaTitle: true,
    metaDescription: true,
    createdAt: true,
    image: {
        select: {
            url: true,
            thumbUrl: true,
        },
    },
    categories: {
        orderBy: { createdAt: 'asc' },
        take: 1,
        select: {
            category: {
                select: {
                    name: true,
                    slug: true,
                },
            },
        },
    },
    authors: {
        orderBy: { sortOrder: 'asc' },
        select: {
            user: {
                select: {
                    name: true,
                    slug: true,
                    photo: {
                        select: {
                            url: true,
                            thumbUrl: true,
                        },
                    },
                },
            },
        },
    },
} satisfies Prisma.PostSelect;

type Row = Prisma.PostGetPayload<{
    select: typeof postSelect;
}>;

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
        image: p.image
            ? {
                  url: p.image.url,
                  thumbnail: p.image.thumbUrl ?? undefined,
              }
            : undefined,
        categories: p.categories.map(({ category }) => ({
            name: category.name,
            slug: category.slug,
        })),
        authors: p.authors.map(({ user }) => ({
            name: user.name,
            slug: user.slug,
            photo: user.photo
                ? {
                      url: user.photo.url,
                      thumbnail: user.photo.thumbUrl ?? undefined,
                  }
                : undefined,
        })),
        createdAt: p.createdAt.toISOString(),
    };
}

export async function getTopic(slug: string): Promise<Category | null> {
    await connection();
    const category = await prisma.category.findUnique({
        where: { slug },
        select: {
            name: true,
            slug: true,
            description: true,
        },
    });

    if (!category) return null;

    return {
        name: category.name,
        slug: category.slug,
        description: category.description ?? undefined,
    };
}

export const CATEGORY_PAGE_SIZE = 12; // multiple of 2 and 3 so the grid rows fill evenly

export type ArticlePage = {
    articles: Article[];
    total: number;
    page: number;
    pageSize: number;
    totalPages: number;
};

export async function getArticlesByCategory(
    slug: string,
    { page = 1, pageSize = CATEGORY_PAGE_SIZE }: { page?: number; pageSize?: number } = {}
): Promise<ArticlePage> {
    await connection();

    const safePage = Math.max(1, Math.floor(page));
    const where: Prisma.PostWhereInput = {
        ...livePosts,
        categories: { some: { category: { slug } } },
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

// Topics that have at least one live article, A–Z. Used for the topic chips and static params.
export async function getTopics(): Promise<Category[]> {
    await connection();
    const categories = await prisma.category.findMany({
        orderBy: { name: 'asc' },
        select: {
            name: true,
            slug: true,
            description: true,
        },
    });

    return categories.map((c) => ({
        name: c.name,
        slug: c.slug,
        description: c.description ?? undefined,
    }));
}
