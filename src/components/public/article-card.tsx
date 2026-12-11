import { Article } from '@/types/article.type';
import { Card, CardContent } from '@/components/ui/card';
import ArticleThumbnail from './article-thumbnail';
import { Badge } from '../ui/badge';
import Link from 'next/link';
import ArticleMeta from './article-meta';

export default function ArticleCard({ article }: { article: Article }) {
    return (
        <Card
            key={article.slug}
            className="cm-surface cm-border cm-fg group relative gap-0 overflow-hidden rounded-2xl py-0 shadow-sm"
        >
            <ArticleThumbnail url={article.image?.url} className="h-64" sizes="(min-width: 768px) 33vw, 100vw" />
            <CardContent className="space-y-3 p-5">
                {article.categories.map((category) => (
                    <Badge key={category.slug} variant="secondary" className="cm-surface-2 cm-fg mr-2">
                        {category.name}
                    </Badge>
                ))}

                <h3 className="text-xl font-semibold leading-snug [font-family:var(--font-display)]">
                    <Link
                        href={`/${article.slug}`}
                        className="cm-focus after:absolute after:inset-0 group-hover:underline"
                    >
                        {article.title}
                    </Link>
                </h3>
                {article.summary && (
                    <p className="cm-fg-2 line-clamp-3 text-[15px] leading-relaxed">{article.summary}</p>
                )}
                <ArticleMeta authors={article.authors} createdAt={article.createdAt} read={article.readMinutes} />
            </CardContent>
        </Card>
    );
}
