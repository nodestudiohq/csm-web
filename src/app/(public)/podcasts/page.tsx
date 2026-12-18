import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { Mic, Play } from 'lucide-react';
import { PageHeader } from '@/components/page-header';
import { NewsletterBand } from '@/components/public/newsletter-band';
import { Pagination } from '@/components/public/pagination';
import { parsePage } from '@/lib/article/helper';
import { youtubeThumb, youtubeWatch } from '@/lib/youtube';
import { getPodcastPage } from './actions';

type Props = { searchParams: Promise<{ page?: string }> };

const DESCRIPTION = 'Every episode of our podcast: conversations with the people on the front line of cybersecurity.';

const GRID = {
    backgroundImage:
        'linear-gradient(rgba(255,255,255,.07) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.07) 1px,transparent 1px)',
    backgroundSize: '32px 32px',
};

// UTC so it matches the date picked in the admin
const fmtDate = (iso: string) => new Date(iso).toLocaleDateString('en-US', { dateStyle: 'medium', timeZone: 'UTC' });

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
    const page = parsePage((await searchParams).page);
    const canonical = page > 1 ? `/podcasts?page=${page}` : '/podcasts';
    const title = page > 1 ? `Podcast – Page ${page}` : 'Podcast';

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
            <Suspense fallback={<PodcastsSkeleton />}>
                <PodcastsContent searchParams={searchParams} />
            </Suspense>
        </main>
    );
}

async function PodcastsContent({ searchParams }: Props) {
    const sp = await searchParams;
    const { podcasts, total, page, totalPages } = await getPodcastPage({ page: parsePage(sp.page) });

    // out-of-range page such as ?page=999
    if (podcasts.length === 0 && page > 1) notFound();

    return (
        <>
            <PageHeader
                crumbs={[{ label: 'Podcast' }]}
                title="Podcast"
                description={
                    total > 0 ? `${total} ${total === 1 ? 'episode' : 'episodes'}. ${DESCRIPTION}` : DESCRIPTION
                }
            />

            <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
                {podcasts.length > 0 ? (
                    <>
                        <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                            {podcasts.map((p) => (
                                <li key={p.id} className="flex">
                                    <a
                                        href={youtubeWatch(p.youtubeId)}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="cm-surface cm-border cm-focus group flex w-full flex-col overflow-hidden rounded-2xl border transition-shadow hover:shadow-lg"
                                    >
                                        <div
                                            className="relative aspect-video overflow-hidden"
                                            style={{
                                                background:
                                                    'linear-gradient(140deg,#0B1626 0%,#10383A 55%,#1F7A70 100%)',
                                            }}
                                        >
                                            <div aria-hidden="true" className="absolute inset-0" style={GRID} />
                                            {/* eslint-disable-next-line @next/next/no-img-element */}
                                            <img
                                                src={youtubeThumb(p.youtubeId, 'hqdefault')}
                                                alt=""
                                                loading="lazy"
                                                className="absolute inset-0 h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                                            />
                                            <span
                                                aria-hidden="true"
                                                className="absolute inset-0 bg-linear-to-t from-[#0B1626]/60 via-transparent to-transparent"
                                            />
                                            <span
                                                aria-hidden="true"
                                                className="absolute top-1/2 left-1/2 grid h-14 w-14 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-[#D62839] text-white shadow-lg transition-transform group-hover:scale-110"
                                            >
                                                <Play className="ml-0.5 h-6 w-6 fill-current" />
                                            </span>
                                        </div>

                                        <div className="flex flex-1 flex-col gap-2 p-5">
                                            <time dateTime={p.createdAt} className="cm-muted text-xs">
                                                {fmtDate(p.createdAt)}
                                            </time>
                                            <h2 className="line-clamp-3 text-lg leading-snug font-extrabold tracking-tight [font-family:var(--font-display)]">
                                                {p.title}
                                                <span className="sr-only"> (opens YouTube in a new tab)</span>
                                            </h2>
                                        </div>
                                    </a>
                                </li>
                            ))}
                        </ul>

                        <Pagination basePath="/podcasts" page={page} totalPages={totalPages} />
                    </>
                ) : (
                    <div className="cm-surface cm-border mx-auto flex max-w-xl flex-col items-center gap-3 rounded-2xl border p-10 text-center">
                        <div className="cm-surface-2 grid size-12 place-items-center rounded-full">
                            <Mic className="size-5" aria-hidden="true" />
                        </div>
                        <p className="font-semibold">No episodes yet</p>
                        <p className="cm-fg-2 text-sm">New conversations are on the way. Check back soon.</p>
                    </div>
                )}
            </section>

            <NewsletterBand />
        </>
    );
}

function PodcastsSkeleton() {
    return (
        <div aria-busy="true">
            <div className="mx-auto max-w-7xl px-4 pt-8 sm:px-6">
                <div className="min-h-48 animate-pulse rounded-2xl bg-muted/40" />
            </div>
            <div className="mx-auto max-w-7xl px-4 pt-10 sm:px-6">
                <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                    {Array.from({ length: 6 }).map((_, i) => (
                        <div key={i} className="aspect-4/3 animate-pulse rounded-2xl bg-muted/40" />
                    ))}
                </div>
            </div>
        </div>
    );
}
