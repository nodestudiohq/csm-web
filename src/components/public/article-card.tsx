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
            <ArticleThumbnail
                url={article.image?.url}
                // 3:2 scales with the card width, so it looks right in 2, 3 or 4 columns
                className="aspect-3/2 w-full"
                // 4 columns on desktop, 2 on tablets, 1 on phones
                sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw"
            />
            <CardContent className="space-y-3 p-5">
                {article.categories.map((category) => (
                    <Badge key={category.slug} variant="secondary" className="cm-surface-2 cm-fg mr-2">
                        {category.name}
                    </Badge>
                ))}

                <h3 className="text-base font-semibold leading-snug [font-family:var(--font-display)]">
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
