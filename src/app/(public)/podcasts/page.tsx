import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { Mic, Play } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { PageHeader } from '@/components/page-header';
import { NewsletterBand } from '@/components/public/newsletter-band';
import { Pagination } from '@/components/public/pagination';
import { parsePage } from '@/lib/article/helper';
import { youtubeThumb, youtubeWatch } from '@/lib/youtube';
import type { Podcast } from '@/types/podcast.type';
import { getPodcastCategories, getPodcastPage } from './actions';

type Props = { searchParams: Promise<{ page?: string; category?: string }> };

const DESCRIPTION = 'Every episode of our podcast: conversations with the people on the front line of cybersecurity.';

const GRID = {
    backgroundImage:
        'linear-gradient(rgba(255,255,255,.07) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.07) 1px,transparent 1px)',
    backgroundSize: '32px 32px',
};

// UTC so it matches the date picked in the admin
const fmtDate = (iso: string) => new Date(iso).toLocaleDateString('en-US', { dateStyle: 'medium', timeZone: 'UTC' });

const cleanCategory = (raw?: string) => (raw ?? '').trim().slice(0, 100) || undefined;

function href(category: string | undefined, page: number) {
    const sp = new URLSearchParams();
    if (category) sp.set('category', category);
    if (page > 1) sp.set('page', String(page));
    const qs = sp.toString();
    return qs ? `/podcasts?${qs}` : '/podcasts';
}

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
    const sp = await searchParams;
    const page = parsePage(sp.page);
    const canonical = href(cleanCategory(sp.category), page);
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
            <Suspense fallback={<div className="mx-auto h-96 max-w-7xl animate-pulse px-4 py-10 sm:px-6" />}>
                <Content searchParams={searchParams} />
            </Suspense>
        </main>
    );
}

async function Content({ searchParams }: Props) {
    const sp = await searchParams;
    const category = cleanCategory(sp.category);

    const [{ podcasts, total, page, totalPages }, categories] = await Promise.all([
        getPodcastPage({ page: parsePage(sp.page), category }),
        getPodcastCategories(),
    ]);

    // unknown category, or out-of-range page such as ?page=999
    if (category && !categories.some((c) => c.slug === category)) notFound();
    if (podcasts.length === 0 && page > 1) notFound();

    const chip = (active: boolean) =>
        `cm-border cm-focus inline-block rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors ${
            active ? 'cm-brand-bg' : 'cm-surface cm-fg-2 cm-hover-fg'
        }`;

    return (
        <>
            <PageHeader
                crumbs={[{ label: 'Podcast' }]}
                title="Podcast"
                description={
                    total > 0 ? `${total} ${total === 1 ? 'episode' : 'episodes'}. ${DESCRIPTION}` : DESCRIPTION
                }
            >
                {categories.length > 0 && (
                    <ul className="flex flex-wrap gap-2" aria-label="Podcast categories">
                        <li>
                            <Link
                                href="/podcasts"
                                className={chip(!category)}
                                aria-current={!category ? 'page' : undefined}
                            >
                                All
                            </Link>
                        </li>
                        {categories.map((c) => (
                            <li key={c.slug}>
                                <Link
                                    href={href(c.slug, 1)}
                                    className={chip(category === c.slug)}
                                    aria-current={category === c.slug ? 'page' : undefined}
                                >
                                    {c.name} <span className="opacity-60">({c.count})</span>
                                </Link>
                            </li>
                        ))}
                    </ul>
                )}
            </PageHeader>

            <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
                {podcasts.length > 0 ? (
                    <>
                        <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
                            {podcasts.map((p) => (
                                <li key={p.id} className="flex">
                                    <EpisodeCard p={p} />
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
                        <p className="font-semibold">No episodes here yet</p>
                        <p className="cm-fg-2 text-sm">New conversations are on the way. Check back soon.</p>
                    </div>
                )}
            </section>
            <p className="cm-fg-2 pb-10 text-center text-sm">
                Looking for older episodes?{' '}
                <Link href="/podcasts/archive" className="cm-brand-text font-semibold hover:underline">
                    Browse the podcast archive
                </Link>
            </p>

            <NewsletterBand />
        </>
    );
}

function EpisodeCard({ p }: { p: Podcast }) {
    // uploaded thumbnail first, then the YouTube one, then just the gradient cover
    const src = p.thumbnailUrl ?? (p.youtubeId ? youtubeThumb(p.youtubeId, 'hqdefault') : null);

    const body = (
        <>
            <div
                className="relative aspect-video overflow-hidden"
                style={{ background: 'linear-gradient(140deg,#0B1626 0%,#10383A 55%,#1F7A70 100%)' }}
            >
                <div aria-hidden="true" className="absolute inset-0" style={GRID} />
                {src && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                        src={src}
                        alt=""
                        loading="lazy"
                        className="absolute inset-0 h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                )}
                <span
                    aria-hidden="true"
                    className="absolute inset-0 bg-linear-to-t from-[#0B1626]/60 via-transparent to-transparent"
                />
                {p.youtubeId ? (
                    <span
                        aria-hidden="true"
                        className="absolute top-1/2 left-1/2 grid h-12 w-12 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-[#D62839] text-white shadow-lg transition-transform group-hover:scale-110"
                    >
                        <Play className="ml-0.5 h-5 w-5 fill-current" />
                    </span>
                ) : (
                    !src && (
                        <Mic
                            aria-hidden="true"
                            className="absolute top-1/2 left-1/2 h-8 w-8 -translate-x-1/2 -translate-y-1/2 text-white/60"
                        />
                    )
                )}
            </div>

            <div className="flex flex-1 flex-col gap-2 p-4">
                <div className="flex flex-wrap items-center gap-2">
                    {p.category && (
                        <Badge variant="secondary" className="cm-surface-2 cm-fg">
                            {p.category.name}
                        </Badge>
                    )}
                    <time dateTime={p.createdAt} className="cm-muted text-xs">
                        {fmtDate(p.createdAt)}
                    </time>
                </div>

                <h2 className="line-clamp-2 text-base leading-snug font-extrabold tracking-tight [font-family:var(--font-display)]">
                    {p.title}
                    {p.youtubeId && <span className="sr-only"> (opens YouTube in a new tab)</span>}
                </h2>

                {p.description && <p className="cm-fg-2 line-clamp-2 text-sm leading-relaxed">{p.description}</p>}

                {!p.youtubeId && <p className="cm-muted mt-auto text-xs font-medium">Video coming soon</p>}
            </div>
        </>
    );

    const card = 'cm-surface cm-border group flex w-full flex-col overflow-hidden rounded-2xl border';

    // With a video the whole card is a link to YouTube. Without one it is a plain card.
    return p.youtubeId ? (
        <a
            href={youtubeWatch(p.youtubeId)}
            target="_blank"
            rel="noopener noreferrer"
            className={`${card} cm-focus transition-shadow hover:shadow-lg`}
        >
            {body}
        </a>
    ) : (
        <div className={card}>{body}</div>
    );
}
