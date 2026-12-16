import { getArticlePage, type ArticlePage } from '@/lib/article/helper';

export function getLatestArticles(opts?: { page?: number; pageSize?: number }): Promise<ArticlePage> {
    return getArticlePage({}, opts);
}
