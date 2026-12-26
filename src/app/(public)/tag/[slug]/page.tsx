import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { PageHeader } from '@/components/page-header';
import { NewsletterBand } from '@/components/public/newsletter-band';
import { SectionHeading } from '@/components/public/section-heading';
import ArticleCard from '@/components/public/article-card';
import { Pagination } from '@/components/public/pagination';
import { parsePage } from '@/lib/article/helper';
import { getArticlesByTag, getPopularTags, getTag } from './actions';

type Props = {
    params: Promise<{ slug: string }>;
    searchParams: Promise<{ page?: string }>;
};

const BUILD_PLACEHOLDER_SLUG = '__build_validation__';

export function generateStaticParams() {
    return [{ slug: BUILD_PLACEHOLDER_SLUG }];
}

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
    const { slug } = await params;
    if (slug === BUILD_PLACEHOLDER_SLUG) return {};

    const [tag, sp] = await Promise.all([getTag(slug), searchParams]);
    if (!tag) return {};

    const page = parsePage(sp.page);
    const canonical = page > 1 ? `/tag/${slug}?page=${page}` : `/tag/${slug}`;
    const title = page > 1 ? `${tag.name} – Page ${page}` : tag.name;
    const description = tag.description ?? `Articles tagged ${tag.name} on CyberSecurity Magazine.`;

    return {
        title,
        description,
        alternates: { canonical },
        openGraph: { title: `${title} | CyberSecurity Magazine`, description, url: canonical },
    };
}

export default function Page({ params, searchParams }: Props) {
    return (
        <main>
            <Suspense fallback={<TagSkeleton />}>
                <TagPageContent params={params} searchParams={searchParams} />
            </Suspense>
        </main>
    );
}

async function TagPageContent({ params, searchParams }: Props) {
    const [{ slug }, sp] = await Promise.all([params, searchParams]);
    if (slug === BUILD_PLACEHOLDER_SLUG) notFound();

    const [tag, result, popular] = await Promise.all([
        getTag(slug),
        getArticlesByTag(slug, { page: parsePage(sp.page) }),
        getPopularTags(),
    ]);
    if (!tag) notFound();

    const { articles, total, page, totalPages } = result;
    // out-of-range page such as ?page=999
    if (articles.length === 0 && page > 1) notFound();

    return (
        <>
            <PageHeader
                crumbs={[{ label: 'Tag' }, { label: tag.name }]}
                title={`#${tag.name}`}
                description={
                    tag.description ??
                    (total > 0
                        ? `${total} ${total === 1 ? 'article' : 'articles'} tagged ${tag.name}.`
                        : `Articles tagged ${tag.name}.`)
                }
            >
                {popular.filter((t) => t.slug !== slug).length > 0 && (
                    <ul className="flex flex-wrap gap-2" aria-label="Popular tags">
                        {popular
                            .filter((t) => t.slug !== slug)
                            .map((t) => (
                                <li key={t.slug}>
                                    <Link
                                        href={`/tag/${t.slug}`}
                                        className="cm-surface cm-border cm-fg-2 cm-hover-fg cm-focus inline-block rounded-full border px-3.5 py-1.5 text-sm font-medium"
                                    >
                                        #{t.name}
                                    </Link>
                                </li>
                            ))}
                    </ul>
                )}
            </PageHeader>

            <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
                {articles.length > 0 ? (
                    <>
                        <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
                            {articles.map((a) => (
                                <li key={a.slug} className="flex">
                                    <ArticleCard article={a} />
                                </li>
                            ))}
                        </ul>

                        <Pagination basePath={`/tag/${slug}`} page={page} totalPages={totalPages} />
                    </>
                ) : (
                    <div className="cm-surface cm-border max-w-xl rounded-2xl border p-8">
                        <SectionHeading title="Nothing here yet" />
                        <p className="cm-fg-2">There are no published articles with this tag yet.</p>
                        <Link href="/latest" className="cm-brand-text mt-4 inline-block font-semibold hover:underline">
                            See latest articles
                        </Link>
                    </div>
                )}
            </section>

            <NewsletterBand />
        </>
    );
}

function TagSkeleton() {
    return (
        <div aria-busy="true">
            <div className="mx-auto max-w-7xl px-4 pt-8 sm:px-6">
                <div className="min-h-48 animate-pulse rounded-2xl bg-muted/40" />
            </div>
            <div className="mx-auto max-w-7xl px-4 pt-10 sm:px-6">
                <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                    {Array.from({ length: 6 }).map((_, i) => (
                        <div key={i} className="h-80 animate-pulse rounded-2xl bg-muted/40" />
                    ))}
                </div>
            </div>
        </div>
    );
}
