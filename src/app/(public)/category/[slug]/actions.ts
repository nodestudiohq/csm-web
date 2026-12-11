import { prisma } from '@/lib/prisma';
import { slugify } from '@/lib/slug';
import { Prisma, PostStatus, PostType } from '@/generated/prisma/client';
import { connection } from 'next/server';

export type Topic = { name: string; slug: string; count: number; description: string | null };
export type Article = {
    slug: string;
    title: string;
    excerpt: string;
    category: { name: string; slug: string };
    author: { name: string; slug: string };
    createdAt: string; // ISO
    updatedAt?: string;
    readMinutes: number;
    views: number;
    tags: string[];
};

// What counts as "live on the site"; keep the topic count and the article list on the same rule
const livePosts: Prisma.PostWhereInput = { type: PostType.POST, status: PostStatus.PUBLISHED };

// User has no slug column yet, so build one from id + name (unique, and stable even if the name changes)
const authorSlug = (id: number, name: string) => `${id}-${slugify(name)}`.replace(/-$/, '');

export async function getTopic(slug: string): Promise<Topic | null> {
    await connection();
    const category = await prisma.category.findUnique({
        where: { slug },
        select: {
            name: true,
            slug: true,
            description: true,
            // Counted in SQL, only for posts that are live on the site
            _count: { select: { postCategories: { where: { post: livePosts } } } },
        },
    });

    if (!category) return null;

    return {
        name: category.name,
        slug: category.slug,
        description: category.description,
        count: category._count.postCategories,
    };
}

export async function getArticlesByCategory(
    slug: string,
    { page = 1, pageSize = 20 }: { page?: number; pageSize?: number } = {}
): Promise<Article[]> {
    await connection();
    const posts = await prisma.post.findMany({
        where: { ...livePosts, categories: { some: { category: { slug } } } },
        orderBy: [{ id: 'desc' }],
        skip: (Math.max(1, page) - 1) * pageSize,
        take: pageSize,
        select: {
            slug: true,
            title: true,
            summary: true,
            readingTime: true,
            viewCount: true,
            createdAt: true,
            updatedAt: true,
            // Only the category being viewed
            categories: {
                where: { category: { slug } },
                take: 1,
                select: { category: { select: { name: true, slug: true } } },
            },
            // Primary author = first in byline order; owner is the fallback
            authors: { orderBy: { sortOrder: 'asc' }, take: 1, select: { user: { select: { id: true, name: true } } } },
            owner: { select: { id: true, name: true } },
        },
    });

    return posts.map((p) => {
        const author = p.authors[0]?.user ?? p.owner;
        const category = p.categories[0].category;

        return {
            slug: p.slug,
            title: p.title,
            excerpt: p.summary ?? '',
            category: { name: category.name, slug: category.slug },
            author: { name: author.name, slug: authorSlug(author.id, author.name) },
            createdAt: p.createdAt.toISOString(),
            updatedAt: p.updatedAt.toISOString(),
            readMinutes: p.readingTime ?? 1,
            views: p.viewCount,
            tags: [], // the schema has no tags; see note
        };
    });
}

// Topics that have at least one live article, A–Z. Used for the topic chips and static params.
export async function getTopics(): Promise<Topic[]> {
    await connection();
    const categories = await prisma.category.findMany({
        orderBy: { name: 'asc' },
        select: {
            name: true,
            slug: true,
            description: true,
            _count: { select: { postCategories: { where: { post: livePosts } } } },
        },
    });

    return categories
        .map((c) => ({
            name: c.name,
            slug: c.slug,
            description: c.description,
            count: c._count.postCategories,
        }))
        .filter((t) => t.count > 0);
}
