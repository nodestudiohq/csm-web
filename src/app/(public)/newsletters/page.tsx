import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { ArrowRight, Mail } from 'lucide-react';
import { PageHeader } from '@/components/page-header';
import { NewsletterBand } from '@/components/public/newsletter-band';
import { Pagination } from '@/components/public/pagination';
import { parsePage } from '@/lib/article/helper';
import { getNewsletterPage } from './actions';

type Props = { searchParams: Promise<{ page?: string }> };

const DESCRIPTION = 'Past issues of the CyberSecurity Magazine weekly briefing.';
const fmt = (d: Date) =>
    d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
    const page = parsePage((await searchParams).page);
    const canonical = page > 1 ? `/newsletters?page=${page}` : '/newsletters';
    const title = page > 1 ? `Newsletter archive – Page ${page}` : 'Newsletter archive';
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
            <Suspense fallback={<div className="mx-auto h-96 max-w-7xl animate-pulse px-4 py-10 sm:px-6" />}>
                <Content searchParams={searchParams} />
            </Suspense>
        </main>
    );
}

async function Content({ searchParams }: Props) {
    const { items, total, page, totalPages } = await getNewsletterPage({
        page: parsePage((await searchParams).page),
    });
    if (items.length === 0 && page > 1) notFound();

    return (
        <>
            <PageHeader
                crumbs={[{ label: 'Newsletters' }]}
                title="Newsletter archive"
                description={total > 0 ? `${total} ${total === 1 ? 'issue' : 'issues'}. ${DESCRIPTION}` : DESCRIPTION}
            />

            <section className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
                {items.length > 0 ? (
                    <>
                        <ul className="cm-border border-y">
                            {items.map((n) => (
                                <li key={n.slug} className="cm-border border-b last:border-b-0">
                                    <Link
                                        href={`/newsletters/${n.slug}`}
                                        className="cm-hover-bg cm-focus group flex items-center justify-between gap-4 px-2 py-5 transition-colors"
                                    >
                                        <div className="min-w-0">
                                            <p className="cm-muted text-xs">Weekly briefing</p>
                                            <h2 className="mt-1 text-lg font-extrabold leading-snug [font-family:var(--font-display)]">
                                                <time dateTime={n.sentAt.toISOString()}>{fmt(n.sentAt)}</time>
                                            </h2>
                                        </div>
                                        <ArrowRight
                                            className="h-4 w-4 shrink-0 opacity-40 transition group-hover:translate-x-0.5 group-hover:opacity-100"
                                            aria-hidden="true"
                                        />
                                    </Link>
                                </li>
                            ))}
                        </ul>
                        <Pagination basePath="/newsletters" page={page} totalPages={totalPages} />
                    </>
                ) : (
                    <div className="cm-surface cm-border mx-auto flex max-w-xl flex-col items-center gap-3 rounded-2xl border p-10 text-center">
                        <div className="cm-surface-2 grid size-12 place-items-center rounded-full">
                            <Mail className="size-5" aria-hidden="true" />
                        </div>
                        <p className="font-semibold">No issues yet</p>
                        <p className="cm-fg-2 text-sm">Subscribe below and the next briefing lands in your inbox.</p>
                    </div>
                )}
            </section>

            <NewsletterBand />
        </>
    );
}
