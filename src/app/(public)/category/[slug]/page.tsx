import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { SectionHeading } from '@/components/public/section-heading';
import { PageHeader } from '@/components/page-header';
import { NewsletterBand } from '@/components/public/newsletter-band';
import ArticleCard from '@/components/public/article-card';
import { Pagination } from '@/components/public/pagination';
import { getArticlesByCategory, getTopic, getTopics } from './actions';

type Props = {
    params: Promise<{ slug: string }>;
    searchParams: Promise<{ page?: string }>;
};

const BUILD_PLACEHOLDER_SLUG = '__build_validation__';

export function generateStaticParams() {
    return [{ slug: BUILD_PLACEHOLDER_SLUG }];
}

function parsePage(raw?: string) {
    const n = Number.parseInt(raw ?? '1', 10);
    return Number.isFinite(n) && n > 0 ? n : 1;
}

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
    const { slug } = await params;
    if (slug === BUILD_PLACEHOLDER_SLUG) return {};

    const [topic, sp] = await Promise.all([getTopic(slug), searchParams]);
    if (!topic) return {};

    const page = parsePage(sp.page);
    const canonical = page > 1 ? `/category/${slug}?page=${page}` : `/category/${slug}`;
    const title = page > 1 ? `${topic.name} – Page ${page}` : topic.name;

    return {
        title,
        description: topic.description,
        alternates: { canonical },
        openGraph: {
            title: `${title} | CyberSecurity Magazine`,
            description: `${topic.description}`,
            url: canonical,
        },
    };
}

export default function Page({ params, searchParams }: Props) {
    return (
        <main>
            <Suspense fallback={<CategorySkeleton />}>
                <CategoryPageContent params={params} searchParams={searchParams} />
            </Suspense>
        </main>
    );
}

async function CategoryPageContent({ params, searchParams }: Props) {
    const [{ slug }, sp] = await Promise.all([params, searchParams]);
    const requestedPage = parsePage(sp.page);

    const [topic, result, topics] = await Promise.all([
        getTopic(slug),
        getArticlesByCategory(slug, { page: requestedPage }),
        getTopics(),
    ]);
    if (!topic) notFound();

    const { articles, page, totalPages } = result;
    // Out-of-range page (e.g. ?page=999) on a category that does have articles
    if (articles.length === 0 && page > 1) notFound();

    return (
        <>
            <PageHeader
                crumbs={[{ label: 'Category' }, { label: topic.name }]}
                title={topic.name}
                description={topic.description ?? topic.name}
            >
                <ul className="flex flex-wrap gap-2" aria-label="Other topics">
                    {topics
                        .filter((t) => t.slug !== slug)
                        .map((t) => (
                            <li key={t.slug}>
                                <Link
                                    href={`/category/${t.slug}`}
                                    className="cm-surface cm-border cm-fg-2 cm-hover-fg cm-focus inline-block rounded-full border px-3.5 py-1.5 text-sm font-medium"
                                >
                                    {t.name}
                                </Link>
                            </li>
                        ))}
                </ul>
            </PageHeader>

            <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
                {articles.length > 0 ? (
                    <>
                        <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                            {articles.map((a) => (
                                <li key={a.slug} className="flex">
                                    <ArticleCard article={a} />
                                </li>
                            ))}
                        </ul>

                        <Pagination basePath={`/category/${slug}`} page={page} totalPages={totalPages} />
                    </>
                ) : (
                    <div className="cm-surface cm-border max-w-xl rounded-2xl border p-8">
                        <SectionHeading title="Nothing here yet" />
                        <p className="cm-fg-2">
                            We have not published in this topic recently. Try the latest reporting instead.
                        </p>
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

function CategorySkeleton() {
    return (
        <div aria-busy="true">
            <div className="mx-auto max-w-7xl px-4 pt-8 sm:px-6 sm:pt-10">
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
