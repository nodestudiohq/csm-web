// components/article-parts.tsx  (server components)
import Link from 'next/link';
import { ArrowUpRight, Clock } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { GRID, coverFor, fmtDate } from '@/lib/ui';
import { Article } from '@/lib/data';

export function Cover({ slug, className = '' }: { slug: string; className?: string }) {
    return (
        <div
            aria-hidden="true"
            className={`relative overflow-hidden ${className}`}
            style={{ background: coverFor(slug) }}
        >
            <div className="absolute inset-0" style={GRID} />
        </div>
    );
}

export function ArticleCard({ a }: { a: Article }) {
    return (
        <Card className="cm-surface cm-border cm-fg group relative gap-0 overflow-hidden rounded-2xl py-0 shadow-sm">
            <Cover slug={a.category.slug} className="h-44" />
            <CardContent className="space-y-3 p-5">
                <Badge variant="secondary" className="cm-surface-2 cm-fg">
                    {a.category.name}
                </Badge>
                <h3 className="text-xl font-semibold leading-snug [font-family:var(--font-display)]">
                    <Link href={`/${a.slug}`} className="cm-focus after:absolute after:inset-0 group-hover:underline">
                        {a.title}
                    </Link>
                </h3>
                <p className="cm-fg-2 line-clamp-3 text-[15px] leading-relaxed">{a.excerpt}</p>
                {/* <Meta a={a} /> */}
            </CardContent>
        </Card>
    );
}
