import { prisma } from '@/lib/prisma';
import { Prisma, PostStatus, PostType } from '@/generated/prisma/client';
import { connection } from 'next/server';
import { Category } from '@/types/category.type';
import { Article } from '@/types/article.type';
import { ArticlePage, getArticlePage } from '@/lib/article/helper';

// What counts as "live on the site"; keep the topic count and the article list on the same rule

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

export function getArticlesByCategory(slug: string, opts?: { page?: number; pageSize?: number }): Promise<ArticlePage> {
    return getArticlePage({ categories: { some: { category: { slug } } } }, opts);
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
