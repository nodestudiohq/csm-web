import { prisma } from '@/lib/prisma';
import { connection } from 'next/server';
import { Author } from '@/types/author.type';
import { ArticlePage, getArticlePage } from '@/lib/article/helper';

export async function getAuthor(slug: string): Promise<Author | null> {
    await connection();
    const authorRow = await prisma.user.findUnique({ where: { slug }, include: { photo: true } });

    return authorRow
        ? {
              name: authorRow.name,
              slug: authorRow.slug,
              bio: authorRow.bio ?? undefined,
              photo: authorRow.photo
                  ? {
                        url: authorRow.photo.url,
                        thumbnail: authorRow.photo.thumbUrl ?? undefined,
                    }
                  : undefined,
          }
        : null;
}

export function getArticlesByAuthor(slug: string, opts?: { page?: number; pageSize?: number }): Promise<ArticlePage> {
    return getArticlePage({ authors: { some: { user: { slug } } } }, opts);
}
