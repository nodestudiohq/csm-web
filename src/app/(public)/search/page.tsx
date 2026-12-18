import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { PageHeader } from '@/components/page-header';
import { NewsletterBand } from '@/components/public/newsletter-band';
import ArticleCard from '@/components/public/article-card';
import { Pagination } from '@/components/public/pagination';
import { parsePage } from '@/lib/article/helper';
import { normalizeQuery, searchArticles } from './actions';

type Props = {
    searchParams: Promise<{ q?: string; page?: string }>;
};

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
    const sp = await searchParams;
    const q = normalizeQuery(sp.q);

    return {
        title: q ? `Search results for “${q}”` : 'Search',
        robots: { index: false, follow: true }, // keep search result pages out of the index
        alternates: { canonical: '/search' },
    };
}

export default function Page({ searchParams }: Props) {
    return (
        <main>
            <Suspense fallback={<SearchSkeleton />}>
                <SearchPageContent searchParams={searchParams} />
            </Suspense>
        </main>
    );
}

async function SearchPageContent({ searchParams }: Props) {
    const sp = await searchParams;
    const q = normalizeQuery(sp.q);
    const requestedPage = parsePage(sp.page);
    const basePath: string = `/search?q=${q}`;

    const result = await searchArticles(q, { page: requestedPage });
    const { articles, total, page, totalPages } = result;

    if (q && articles.length === 0 && page > 1) notFound();

    return (
        <>
            <PageHeader
                crumbs={[{ label: 'Search' }]}
                title={q ? `Results for “${q}”` : 'Search'}
                description={
                    q
                        ? `${total} ${total === 1 ? 'article' : 'articles'} found`
                        : 'Search CyberSecurity Magazine for reporting, analysis and guides.'
                }
            >
                <form action="/search" method="get" role="search" className="flex max-w-xl gap-2">
                    <label htmlFor="search-q" className="sr-only">
                        Search articles
                    </label>
                    <input
                        id="search-q"
                        type="search"
                        name="q"
                        defaultValue={q}
                        maxLength={100}
                        placeholder="Search articles…"
                        autoComplete="off"
                        className="cm-surface cm-border cm-focus h-11 flex-1 rounded-full border px-5 text-sm"
                    />
                    <button type="submit" className="cm-brand-bg cm-focus h-11 rounded-full px-6 text-sm font-semibold">
                        Search
                    </button>
                </form>
            </PageHeader>

            <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
                {!q ? (
                    <p className="cm-fg-2">Type a keyword above to find articles.</p>
                ) : articles.length > 0 ? (
                    <>
                        <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                            {articles.map((a) => (
                                <li key={a.slug} className="flex">
                                    <ArticleCard article={a} />
                                </li>
                            ))}
                        </ul>

                        <Pagination basePath={basePath} page={page} totalPages={totalPages} />
                    </>
                ) : (
                    <div className="cm-surface cm-border max-w-xl rounded-2xl border p-8">
                        <h2 className="text-xl font-bold">No results for “{q}”</h2>
                        <p className="cm-fg-2 mt-2">Check the spelling or try fewer, more general keywords.</p>
                    </div>
                )}
            </section>

            <NewsletterBand />
        </>
    );
}

function SearchSkeleton() {
    return (
        <div aria-busy="true">
            <div className="mx-auto max-w-7xl px-4 pt-8 sm:px-6">
                <div className="h-40 animate-pulse rounded-2xl bg-muted/40" />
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
