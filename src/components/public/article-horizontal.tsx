import { Article } from '@/types/article.type';
import Link from 'next/link';
import ArticleThumbnail from '@/components/public/article-thumbnail';
import ArticleMeta from '@/components/public/article-meta';

export default function ArticleHorizontal({ article }: { article: Article }) {
    return (
        <li
            key={article.slug}
            className="cm-border group relative flex flex-col gap-4 border-b py-6 last:border-b-0 sm:flex-row sm:gap-6"
        >
            <ArticleThumbnail
                className="aspect-3/2 w-full shrink-0 rounded-xl sm:w-60"
                sizes="(min-width: 640px) 240px, 100vw"
                url={article.image?.thumbnail}
            />

            <div className="min-w-0">
                <p className="cm-brand-text text-sm font-semibold">{article.categories[0].name}</p>
                <h3 className="mt-1 text-xl font-semibold leading-snug [font-family:var(--font-display)] md:text-2xl">
                    <Link
                        href={`/${article.slug}`}
                        className="cm-focus after:absolute after:inset-0 group-hover:underline"
                    >
                        {article.title}
                    </Link>
                </h3>
                {article.summary && <p className="cm-fg-2 mt-2 max-w-2xl">{article.summary}</p>}
                <div className="mt-3">
                    <ArticleMeta authors={article.authors} createdAt={article.createdAt} read={article.readMinutes} />
                </div>
            </div>
        </li>
    );
}
