import { Prisma } from '@/generated/prisma/client';
import { getArticlePage, PAGE_SIZE, type ArticlePage } from '@/lib/article/helper';

const MAX_QUERY_LENGTH = 100;
const MAX_TERMS = 5;

export function normalizeQuery(raw?: string): string {
    return (raw ?? '').replace(/\s+/g, ' ').trim().slice(0, MAX_QUERY_LENGTH);
}

export async function searchArticles(query: string, opts?: { page?: number; pageSize?: number }): Promise<ArticlePage> {
    const q = normalizeQuery(query);
    const terms = q.split(' ').filter(Boolean).slice(0, MAX_TERMS);

    if (terms.length === 0) {
        return { articles: [], total: 0, page: 1, pageSize: opts?.pageSize ?? PAGE_SIZE, totalPages: 1 };
    }

    // Every word must match somewhere (title, summary or category name)
    const where: Prisma.PostWhereInput = {
        AND: terms.map((term) => ({
            OR: [
                { title: { contains: term } },
                { summary: { contains: term } },
                { categories: { some: { category: { name: { contains: term } } } } },
            ],
        })),
    };

    return getArticlePage(where, opts);
}
