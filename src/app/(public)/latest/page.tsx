import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { PageHeader } from '@/components/page-header';
import { NewsletterBand } from '@/components/public/newsletter-band';
import ArticleCard from '@/components/public/article-card';
import { Pagination } from '@/components/public/pagination';
import { parsePage } from '@/lib/article/helper';
import { getLatestArticles } from './actions';

type Props = {
    searchParams: Promise<{ page?: string }>;
};

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
    const sp = await searchParams;
    const page = parsePage(sp.page);
    const canonical = page > 1 ? `/latest?page=${page}` : '/latest';
    const title = page > 1 ? `Latest articles – Page ${page}` : 'Latest articles';
    const description = 'The newest reporting, analysis and guides from CyberSecurity Magazine.';

    return {
        title,
        description,
        alternates: { canonical },
        openGraph: { title: `${title} | CyberSecurity Magazine`, description, url: canonical },
    };
}

export default function Page({ searchParams }: Props) {
    return (
        <main>
            <Suspense fallback={<LatestSkeleton />}>
                <LatestPageContent searchParams={searchParams} />
            </Suspense>
        </main>
    );
}

async function LatestPageContent({ searchParams }: Props) {
    const sp = await searchParams;
    const result = await getLatestArticles({ page: parsePage(sp.page) });
    const { articles, page, totalPages } = result;

    // out-of-range page such as ?page=999
    if (articles.length === 0 && page > 1) notFound();

    return (
        <>
            <PageHeader
                crumbs={[{ label: 'Latest' }]}
                title="Latest articles"
                description="The newest reporting, analysis and guides from CyberSecurity Magazine."
            />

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

                        <Pagination basePath="/latest" page={page} totalPages={totalPages} />
                    </>
                ) : (
                    <p className="cm-fg-2">No articles published yet.</p>
                )}
            </section>

            <NewsletterBand />
        </>
    );
}

function LatestSkeleton() {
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
