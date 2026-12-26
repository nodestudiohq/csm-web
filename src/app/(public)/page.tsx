// app/page.tsx  (route "/")
// Server component. All data comes from getData() in ./actions.
// Colours come from the --cm-* tokens, so the page follows light/dark mode.

import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { Suspense } from 'react';
import { ArrowUpRight, TrendingUp } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import ArticleCard from '@/components/public/article-card';
import ArticleHorizontal from '@/components/public/article-horizontal';
import ArticleMeta from '@/components/public/article-meta';
import ArticleThumbnail, { GRID } from '@/components/public/article-thumbnail';
import { NewsletterBand } from '@/components/public/newsletter-band';
import { PodcastSection } from '@/components/public/podcast-section';
import { SectionHeading } from '@/components/public/section-heading';
import { getData } from './actions';

export const metadata: Metadata = {
    title: { absolute: 'CyberSecurity Magazine | News, analysis and advisories' },
    alternates: {
        canonical: '/',
        languages: {
            en: 'https://cybersecurity-magazine.com',
            ja: 'https://ja.cybersecurity-magazine.com',
        },
    },
    openGraph: { title: 'CyberSecurity Magazine', url: '/' },
};

type HomeData = Awaited<ReturnType<typeof getData>>;

// One place for the page width, so every section lines up
const container = 'mx-auto max-w-7xl px-4 sm:px-6';

// Dark in both themes, so white text on it always works
const HERO_BG = 'linear-gradient(140deg,#0B1626 0%,#10383A 55%,#1F7A70 100%)';

/* -------------------------------- page -------------------------------- */

export default function HomePage() {
    return (
        <main>
            <Suspense fallback={<HomeSkeleton />}>
                <HomeContent />
            </Suspense>
        </main>
    );
}

async function HomeContent() {
    const { lead, posts, featured, mostReads, categories, podcasts } = await getData();

    return (
        <>
            <div className="space-y-16 pt-8 pb-6 sm:pt-10">
                {(lead || mostReads.length > 0) && <Hero lead={lead} mostReads={mostReads} />}
                {posts.length > 0 && <Latest posts={posts} />}
                {featured.length > 0 && <Featured featured={featured} />}
                {categories.length > 0 && <Categories categories={categories} />}
            </div>

            {/* these two bring their own vertical padding */}
            <PodcastSection podcasts={podcasts} />
            <NewsletterBand />
        </>
    );
}

/* ------------------------------- sections ------------------------------- */

function Hero({ lead, mostReads }: Pick<HomeData, 'lead' | 'mostReads'>) {
    return (
        <section aria-label="Top stories" className={container}>
            {/* lead 80% / most read 20%; the row height comes from the lead */}
            <div className="grid gap-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,3fr)]">
                {lead && <Lead lead={lead} />}
                {mostReads.length > 0 && <MostRead items={mostReads} />}
            </div>
        </section>
    );
}

function Lead({ lead }: { lead: NonNullable<HomeData['lead']> }) {
    return (
        <article
            className="group relative isolate flex min-h-110 overflow-hidden rounded-2xl text-white shadow-lg lg:min-h-130"
            style={{ background: HERO_BG }}
        >
            {lead.image ? (
                <Image
                    src={lead.image.url}
                    alt=""
                    fill
                    priority
                    sizes="(min-width: 1280px) 840px, 100vw"
                    className="-z-20 object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                />
            ) : (
                <div aria-hidden="true" className="absolute inset-0 -z-10" style={GRID} />
            )}
            <div
                aria-hidden="true"
                className="absolute inset-0 -z-10 bg-linear-to-t from-[#0B1626] via-[#0B1626]/55 to-[#0B1626]/10"
            />

            <div className="mt-auto max-w-3xl p-6 sm:p-10">
                <div className="mb-4 flex flex-wrap items-center gap-2">
                    <span className="text-xs font-semibold tracking-widest text-white/70 uppercase">Top story</span>
                    {lead.categories.map((c) => (
                        <Badge key={c.slug} className="bg-[#D62839] text-white hover:bg-[#D62839]">
                            {c.name}
                        </Badge>
                    ))}
                </div>

                <h1 className="text-3xl leading-[1.08] font-extrabold tracking-tight [font-family:var(--font-display)] sm:text-4xl md:text-5xl">
                    <Link
                        href={`/${lead.slug}`}
                        className="after:absolute after:inset-0 focus-visible:outline focus-visible:outline-offset-4 focus-visible:outline-white"
                    >
                        {lead.title}
                    </Link>
                </h1>

                {lead.summary && (
                    <p className="mt-4 line-clamp-3 max-w-2xl text-base leading-relaxed text-white/80 sm:text-lg">
                        {lead.summary}
                    </p>
                )}

                <div className="mt-5">
                    <ArticleMeta
                        authors={lead.authors}
                        createdAt={lead.createdAt}
                        read={lead.readMinutes}
                        light={true}
                    />
                </div>
            </div>
        </article>
    );
}

function MostRead({ items }: { items: HomeData['mostReads'] }) {
    return (
        // From lg up the card is absolutely positioned inside this box, so it can never make
        // the row taller than the lead. It simply matches it.
        <aside aria-labelledby="most-read-title" className="relative lg:min-h-130">
            <Card className="cm-surface cm-border cm-fg flex-col gap-0 overflow-hidden rounded-2xl py-0 shadow-sm lg:absolute lg:inset-0">
                <h2
                    id="most-read-title"
                    className="flex items-center gap-2 px-4 pt-4 pb-2 text-lg font-extrabold tracking-tight [font-family:var(--font-display)]"
                >
                    <TrendingUp className="cm-brand-text h-4 w-4" aria-hidden="true" />
                    Most read
                </h2>

                <CardContent className="min-h-0 flex-1 overflow-y-auto p-2 pt-0">
                    <ol className="flex h-full flex-col">
                        {items.slice(0, 5).map((a, i) => (
                            <li key={a.slug} className={`min-h-16 flex-1 ${i > 0 ? 'cm-border border-t' : ''}`}>
                                <Link
                                    href={`/${a.slug}`}
                                    className="cm-hover-bg cm-focus flex h-full items-center gap-3 rounded-xl px-2 py-2 transition-colors"
                                >
                                    <span className="cm-rank w-5 shrink-0 text-2xl leading-none font-extrabold [font-family:var(--font-display)]">
                                        {i + 1}
                                    </span>

                                    {/* only when the column is wide enough */}
                                    <ArticleThumbnail
                                        url={a.image?.thumbnail ?? a.image?.url}
                                        className="hidden h-14 w-14 shrink-0 rounded-lg lg:block"
                                        sizes="56px"
                                    />

                                    <span className="min-w-0 flex-1 text-[15px] leading-snug font-semibold">
                                        <span className="line-clamp-3">{a.title}</span>
                                    </span>
                                </Link>
                            </li>
                        ))}
                    </ol>
                </CardContent>
            </Card>
        </aside>
    );
}

function Latest({ posts }: Pick<HomeData, 'posts'>) {
    return (
        <section aria-label="Latest articles" className={container}>
            <SectionHeading title="Latest articles" href="/latest" linkText="All articles" />
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
                {posts.map((a) => (
                    <ArticleCard key={a.slug} article={a} />
                ))}
            </div>
        </section>
    );
}

function Featured({ featured }: Pick<HomeData, 'featured'>) {
    return (
        <section aria-label="Featured articles" className={container}>
            <SectionHeading title="Featured articles" />
            <ul className="cm-border border-y">
                {featured.map((a) => (
                    <ArticleHorizontal key={a.slug} article={a} />
                ))}
            </ul>
        </section>
    );
}

function Categories({ categories }: Pick<HomeData, 'categories'>) {
    return (
        <section aria-label="Browse by category" className={container}>
            <SectionHeading title="Browse by category" />
            <ul className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
                {categories.map((c) => (
                    <li key={c.slug} className="h-full">
                        <Link
                            href={`/category/${c.slug}`}
                            className="cm-surface cm-border cm-focus group relative flex h-full min-h-24 items-center justify-between gap-2 overflow-hidden rounded-xl border py-4 pr-3 pl-5 transition-all hover:-translate-y-0.5 hover:shadow-md"
                        >
                            {/* accent bar */}
                            <span
                                aria-hidden="true"
                                className="absolute inset-y-0 left-0 w-1 bg-[#D62839] opacity-60 transition-opacity group-hover:opacity-100"
                            />
                            <span className="line-clamp-2 font-semibold">{c.name}</span>
                            <ArrowUpRight
                                className="h-4 w-4 shrink-0 opacity-40 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-100"
                                aria-hidden="true"
                            />
                        </Link>
                    </li>
                ))}
            </ul>
        </section>
    );
}

/* ------------------------------- skeleton ------------------------------- */

function HomeSkeleton() {
    return (
        <div aria-busy="true" className="space-y-16 pt-8 sm:pt-10">
            <div className={container}>
                <div className="grid gap-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,3fr)]">
                    <div className="min-h-110 animate-pulse rounded-2xl bg-muted/40 lg:min-h-130" />
                    <div className="hidden animate-pulse rounded-2xl bg-muted/40 lg:block" />
                </div>
            </div>
            <div className={container}>
                <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                    {Array.from({ length: 3 }).map((_, i) => (
                        <div key={i} className="h-80 animate-pulse rounded-2xl bg-muted/40" />
                    ))}
                </div>
            </div>
        </div>
    );
}
