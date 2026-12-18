import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Breadcrumbs } from '@/components/page-header';
import { NewsletterBand } from '@/components/public/newsletter-band';
import ArticleCard from '@/components/public/article-card';
import { Pagination } from '@/components/public/pagination';
import { env } from '@/env';
import { getArticlesByAuthor, getAuthor } from './actions';
import { parsePage } from '@/lib/article/helper';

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

    const [author, sp] = await Promise.all([getAuthor(slug), searchParams]);
    if (!author) return {};

    const page = parsePage(sp.page);
    const canonical = page > 1 ? `/author/${slug}?page=${page}` : `/author/${slug}`;
    const title = page > 1 ? `${author.name} – Page ${page}` : author.name;

    return {
        title,
        description: `${author.name} covers for CyberSecurity Magazine.`,
        alternates: { canonical },
        openGraph: { type: 'profile', title: `${title} | CyberSecurity Magazine`, url: canonical },
    };
}

export default function AuthorPage({ params, searchParams }: Props) {
    return (
        <main>
            <Suspense fallback={<AuthorSkeleton />}>
                <AuthorPageContent params={params} searchParams={searchParams} />
            </Suspense>
        </main>
    );
}

async function AuthorPageContent({ params, searchParams }: Props) {
    const [{ slug }, sp] = await Promise.all([params, searchParams]);
    const requestedPage = parsePage(sp.page);

    const [author, result] = await Promise.all([getAuthor(slug), getArticlesByAuthor(slug, { page: requestedPage })]);
    if (!author) notFound();

    const { articles, page, totalPages } = result;
    if (articles.length === 0 && page > 1) notFound();

    const jsonLd = {
        '@context': 'https://schema.org',
        '@type': 'Person',
        name: author.name,
        description: 'Cyber Security Magazine',
        url: `${env.APP_URL}/author/${author.slug}`,
        jobTitle: 'Reporter',
        worksFor: { '@type': 'Organization', name: 'CyberSecurity Magazine' },
    };

    return (
        <>
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
            />

            <header className="cm-border border-b">
                <div className="mx-auto max-w-7xl px-4 pb-10 pt-8 sm:px-6">
                    <Breadcrumbs items={[{ label: 'Authors' }, { label: author.name }]} />
                    <div className="mt-6 flex flex-col gap-6 sm:flex-row sm:items-center">
                        <Avatar className="h-24 w-24">
                            {author.photo && (
                                <AvatarImage
                                    src={author.photo.url}
                                    alt={author.name}
                                    loading="eager"
                                    className="object-cover"
                                />
                            )}
                            <AvatarFallback
                                className="text-3xl font-semibold"
                                style={{ background: 'var(--cm-fg)', color: 'var(--cm-bg)' }}
                            >
                                {author.name
                                    .split(' ')
                                    .filter(Boolean)
                                    .map((p) => p[0])
                                    .slice(0, 2)
                                    .join('')
                                    .toUpperCase()}
                            </AvatarFallback>
                        </Avatar>
                        <div>
                            <h1 className="text-4xl font-extrabold tracking-tight [font-family:var(--font-display)] md:text-5xl">
                                {author.name}
                            </h1>
                            <p>{author.bio ?? 'Cyber Security Magazine'}</p>
                        </div>
                    </div>
                </div>
            </header>

            <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
                <h2 className="mb-6 text-2xl font-extrabold tracking-tight [font-family:var(--font-display)] md:text-3xl">
                    Recent articles
                </h2>

                {articles.length > 0 ? (
                    <>
                        <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                            {articles.map((a) => (
                                <li key={a.slug} className="flex">
                                    <ArticleCard article={a} />
                                </li>
                            ))}
                        </ul>

                        <Pagination basePath={`/author/${slug}`} page={page} totalPages={totalPages} />
                    </>
                ) : (
                    <p className="cm-fg-2">No articles published yet.</p>
                )}
            </section>

            <NewsletterBand />
        </>
    );
}

function AuthorSkeleton() {
    return (
        <div aria-busy="true">
            <div className="mx-auto max-w-7xl px-4 pt-8 sm:px-6">
                <div className="flex items-center gap-6">
                    <div className="h-24 w-24 animate-pulse rounded-full bg-muted/40" />
                    <div className="h-12 w-64 animate-pulse rounded-lg bg-muted/40" />
                </div>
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
