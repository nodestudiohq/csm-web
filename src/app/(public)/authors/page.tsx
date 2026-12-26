import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { PageHeader } from '@/components/page-header';
import { NewsletterBand } from '@/components/public/newsletter-band';
import { Pagination } from '@/components/public/pagination';
import { parsePage } from '@/lib/article/helper';
import { initials } from '@/lib/ui';
import { getAuthorsPage } from './actions';

type Props = { searchParams: Promise<{ page?: string }> };

const DESCRIPTION = 'Meet the reporters, analysts and contributors behind CyberSecurity Magazine.';

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
    const page = parsePage((await searchParams).page);
    const canonical = page > 1 ? `/authors?page=${page}` : '/authors';
    const title = page > 1 ? `Authors – Page ${page}` : 'Authors';

    return {
        title,
        description: DESCRIPTION,
        alternates: { canonical },
        openGraph: { title: `${title} | CyberSecurity Magazine`, description: DESCRIPTION, url: canonical },
    };
}

export default function Page({ searchParams }: Props) {
    return (
        <main>
            <Suspense fallback={<AuthorsSkeleton />}>
                <AuthorsContent searchParams={searchParams} />
            </Suspense>
        </main>
    );
}

async function AuthorsContent({ searchParams }: Props) {
    const sp = await searchParams;
    const { authors, total, page, totalPages } = await getAuthorsPage({ page: parsePage(sp.page) });

    // out-of-range page such as ?page=999
    if (authors.length === 0 && page > 1) notFound();

    return (
        <>
            <PageHeader
                crumbs={[{ label: 'Authors' }]}
                title="Authors"
                description={total > 0 ? `${total} ${total === 1 ? 'author' : 'authors'}. ${DESCRIPTION}` : DESCRIPTION}
            />

            <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
                {authors.length > 0 ? (
                    <>
                        <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                            {authors.map((a) => (
                                <li key={a.slug} className="flex">
                                    <article className="cm-surface cm-border group relative flex w-full flex-col items-start gap-4 rounded-2xl border p-6 transition-shadow hover:shadow-lg">
                                        <Avatar className="h-20 w-20">
                                            {a.photo && (
                                                <AvatarImage
                                                    src={a.photo.thumbnail ?? a.photo.url}
                                                    alt=""
                                                    className="object-cover"
                                                />
                                            )}
                                            <AvatarFallback
                                                className="text-2xl font-semibold"
                                                style={{ background: 'var(--cm-fg)', color: 'var(--cm-bg)' }}
                                            >
                                                {initials(a.name)}
                                            </AvatarFallback>
                                        </Avatar>

                                        <div className="min-w-0 flex-1">
                                            <h2 className="text-xl font-extrabold tracking-tight [font-family:var(--font-display)]">
                                                <Link
                                                    href={`/author/${a.slug}`}
                                                    className="cm-focus after:absolute after:inset-0 group-hover:underline"
                                                >
                                                    {a.name}
                                                </Link>
                                            </h2>
                                            {a.bio && (
                                                <p className="cm-fg-2 mt-2 line-clamp-3 text-sm leading-relaxed">
                                                    {a.bio}
                                                </p>
                                            )}
                                        </div>

                                        <p className="cm-brand-text text-sm font-semibold">
                                            {a.articleCount} {a.articleCount === 1 ? 'article' : 'articles'}
                                        </p>
                                    </article>
                                </li>
                            ))}
                        </ul>

                        <Pagination basePath="/authors" page={page} totalPages={totalPages} />
                    </>
                ) : (
                    <div className="cm-surface cm-border mx-auto max-w-xl rounded-2xl border p-8 text-center">
                        <p className="font-semibold">No authors yet</p>
                        <p className="cm-fg-2 mt-1 text-sm">Authors appear here once they have a published article.</p>
                    </div>
                )}
            </section>

            <NewsletterBand />
        </>
    );
}

function AuthorsSkeleton() {
    return (
        <div aria-busy="true">
            <div className="mx-auto max-w-7xl px-4 pt-8 sm:px-6">
                <div className="min-h-48 animate-pulse rounded-2xl bg-muted/40" />
            </div>
            <div className="mx-auto max-w-7xl px-4 pt-10 sm:px-6">
                <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                    {Array.from({ length: 6 }).map((_, i) => (
                        <div key={i} className="h-56 animate-pulse rounded-2xl bg-muted/40" />
                    ))}
                </div>
            </div>
        </div>
    );
}
