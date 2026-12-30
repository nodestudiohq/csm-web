import type { MetadataRoute } from 'next';
import { connection } from 'next/server';
import { env } from '@/env';
import { prisma } from '@/lib/prisma';
import { PostStatus } from '@/generated/prisma/client';

// Not indexed: noIndex posts, drafts, deleted posts, /search, /admin, /maintenance
const live = { status: PostStatus.PUBLISHED, noIndex: false } as const;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
    // Needs the database, so build it per request instead of at build time
    await connection();

    const base = env.APP_URL;
    const abs = (path: string) => `${base}${path}`;

    try {
        const [posts, categories, authors, latestPodcast, newsletters] = await Promise.all([
            // Articles (type POST) and standalone pages (type PAGE) both live at /{slug}
            prisma.post.findMany({
                where: live,
                orderBy: { updatedAt: 'desc' },
                select: { slug: true, type: true, updatedAt: true },
                take: 49_000, // sitemap limit is 50,000 URLs per file
            }),
            // Only categories and authors that have at least one live article
            prisma.category.findMany({
                where: { postCategories: { some: { post: { ...live, type: 'POST' } } } },
                select: { slug: true },
            }),
            prisma.user.findMany({
                where: { postAuthors: { some: { post: { ...live, type: 'POST' } } } },
                select: { slug: true },
            }),
            prisma.podcast.aggregate({ _max: { updatedAt: true } }),
            prisma.newsletter.findMany({ select: { slug: true, updatedAt: true } }),
        ]);

        const newest = posts.find((p) => p.type === 'POST')?.updatedAt;

        return [
            { url: abs('/'), lastModified: newest, changeFrequency: 'daily', priority: 1 },
            { url: abs('/latest'), lastModified: newest, changeFrequency: 'daily', priority: 0.8 },
            {
                url: abs('/podcasts'),
                lastModified: latestPodcast._max.updatedAt ?? undefined,
                changeFrequency: 'weekly',
                priority: 0.6,
            },
            ...categories.map((c) => ({
                url: abs(`/category/${c.slug}`),
                changeFrequency: 'daily' as const,
                priority: 0.7,
            })),
            ...authors.map((a) => ({
                url: abs(`/author/${a.slug}`),
                changeFrequency: 'weekly' as const,
                priority: 0.4,
            })),
            ...posts.map((p) => ({
                url: abs(`/${p.slug}`),
                lastModified: p.updatedAt,
                changeFrequency: (p.type === 'POST' ? 'monthly' : 'yearly') as 'monthly' | 'yearly',
                priority: p.type === 'POST' ? 0.9 : 0.5,
            })),
            ...newsletters.map((n) => ({
                url: abs(`/newsletters/${n.slug}`),
                lastModified: n.updatedAt,
                priority: 0.4,
            })),
        ];
    } catch (err) {
        console.error('[sitemap]', err);
        // If the database is down, still return the static pages instead of a 500
        return [
            { url: abs('/'), priority: 1 },
            { url: abs('/latest'), priority: 0.8 },
            { url: abs('/podcasts'), priority: 0.6 },
            { url: abs('/authors'), changeFrequency: 'weekly', priority: 0.5 },
            { url: abs('/newsletters'), changeFrequency: 'weekly', priority: 0.5 },
            { url: abs('/podcasts/archive'), changeFrequency: 'yearly', priority: 0.4 },
        ];
    }
}
