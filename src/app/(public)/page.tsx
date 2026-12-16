// app/page.tsx  (route "/")
// Server component. All data comes from getHomeData() in ./actions.
// shadcn components used: button, badge, card, input, separator, avatar
// Colours come from the --cm-* tokens in magazine-theme.css, so the page follows light/dark mode.

import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { Clock, ArrowUpRight } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { PodcastSection } from '@/components/podcast-section';
import { getData } from './actions';
import { Suspense } from 'react';
import { Article } from '@/types/article.type';
import ArticleHorizontal from '@/components/public/article-horizontal';
import ArticleMeta from '@/components/public/article-meta';
import ArticleThumbnail, { GRID } from '@/components/public/article-thumbnail';
import { SectionHeading } from '@/components/public/section-heading';
import ArticleCard from '@/components/public/article-card';

// export const revalidate = 60; // ISR; also call revalidatePath('/') from your publish action

const YOUTUBE_CHANNEL_URL = 'https://www.youtube.com/@cybersecuritymagazine'; // replace with the real channel

export const metadata: Metadata = {
    title: { absolute: 'CyberSecurity Magazine | News, analysis and advisories' },
    alternates: {
        canonical: '/',
        languages: {
            en: 'https://domain.com',
            ja: 'https://ja.domain.com',
            hi: 'https://hi.domain.com',
            bn: 'https://bn.domain.com',
        },
    },
    openGraph: { title: 'CyberSecurity Magazine', url: '/' },
};

/* ------------------------------ helpers ------------------------------ */

// Covers are dark in both themes, so white text on them always works.
const COVER: Record<string, string> = {
    breaches: 'linear-gradient(140deg,#0B1626 0%,#3A1520 55%,#7A1F2B 100%)',
    vulnerabilities: 'linear-gradient(140deg,#0B1626 0%,#3A230F 55%,#8A4A12 100%)',
    'threat-intel': 'linear-gradient(140deg,#0B1626 0%,#15304F 55%,#2A5F94 100%)',
    defence: 'linear-gradient(140deg,#0B1626 0%,#10383A 55%,#1F7A70 100%)',
    policy: 'linear-gradient(140deg,#0B1626 0%,#2A284F 55%,#4C4890 100%)',
    interviews: 'linear-gradient(140deg,#0B1626 0%,#262B36 55%,#566074 100%)',
};

const coverBg = COVER.defence;

/* -------------------------------- page -------------------------------- */

export default function HomePage() {
    return (
        <main>
            <Suspense fallback={<HomeSkeleton />}>
                <HomePageContent />
            </Suspense>
        </main>
    );
}

async function HomePageContent() {
    const { lead, posts, featured, mostReads, categories } = await getData();

    return (
        <main>
            {/* Hero */}
            {lead && (
                <section aria-labelledby="lead-title" className="mx-auto max-w-7xl px-4 pt-8 sm:px-6 sm:pt-10">
                    <article
                        className="group relative isolate flex min-h-110 overflow-hidden rounded-2xl text-white lg:min-h-130"
                        style={{ background: coverBg }}
                    >
                        {lead.image && (
                            <Image
                                src={lead.image.url}
                                alt={lead.title}
                                fill
                                priority
                                sizes="(min-width: 1280px) 1216px, 100vw"
                                className="-z-20 object-cover"
                            />
                        )}
                        {!lead.image && <div className="absolute inset-0 -z-10" style={GRID} />}
                        <div className="absolute inset-0 -z-10 bg-linear-to-t from-[#0B1626]/90 via-[#0B1626]/30 to-transparent" />
                        <div className="mt-auto max-w-3xl p-6 sm:p-10">
                            {lead.categories.map((category) => (
                                <Badge
                                    key={category.slug}
                                    className="mb-4 mr-2 bg-[#D62839] text-white hover:bg-[#D62839]"
                                >
                                    {category.name}
                                </Badge>
                            ))}
                            <h1
                                id="lead-title"
                                className="text-3xl font-extrabold leading-[1.08] tracking-tight [font-family:var(--font-display)] sm:text-4xl md:text-5xl"
                            >
                                <Link
                                    href={`/${lead.slug}`}
                                    className="after:absolute after:inset-0 focus-visible:outline focus-visible:outline-offset-4 focus-visible:outline-white"
                                >
                                    {lead.title}
                                </Link>
                            </h1>
                            {lead.summary && (
                                <p className="mt-4 max-w-2xl text-base leading-relaxed text-white/80 sm:text-lg">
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
                </section>
            )}

            {/* Latest */}
            {posts.length > 0 && (
                <section aria-labelledby="latest-title" className="mx-auto max-w-7xl px-4 pt-16 sm:px-6">
                    <div className="mb-6 flex items-end justify-between gap-4">
                        <h2
                            id="latest-title"
                            className="text-2xl font-extrabold tracking-tight [font-family:var(--font-display)] md:text-3xl"
                        >
                            Latest articles
                        </h2>
                        <Link
                            href="/latest"
                            className="cm-fg-2 cm-hover-brand inline-flex items-center gap-1 text-sm font-medium"
                        >
                            All articles
                            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                        </Link>
                    </div>
                    <div className="grid gap-6 md:grid-cols-3">
                        {posts.map((a) => (
                            <ArticleCard key={a.slug} article={a} />
                        ))}
                    </div>
                </section>
            )}

            {/* Featured + most read */}
            {(featured.length > 0 || mostReads.length > 0) && (
                <section className="mx-auto max-w-7xl px-4 pt-16 sm:px-6">
                    <div className="grid gap-10 lg:grid-cols-[1fr_340px]">
                        <div>
                            {featured.length > 0 && (
                                <>
                                    <SectionHeading title="Featured articles" />
                                    <ul className="cm-border border-y">
                                        {featured.map((a) => (
                                            <ArticleHorizontal key={a.slug} article={a} />
                                        ))}
                                    </ul>
                                </>
                            )}
                        </div>

                        {mostReads.length > 0 && (
                            <aside aria-labelledby="most-read-title">
                                <h2
                                    id="most-read-title"
                                    className="mb-6 text-2xl font-extrabold tracking-tight [font-family:var(--font-display)] md:text-3xl"
                                >
                                    Most read
                                </h2>
                                <Card className="cm-surface cm-border cm-fg gap-0 rounded-2xl py-0 shadow-sm">
                                    <CardContent className="p-2">
                                        <ol>
                                            {mostReads.map((a, i) => (
                                                <li key={a.slug}>
                                                    {i > 0 && <Separator className="cm-line-bg" />}
                                                    <Link
                                                        href={`/${a.slug}`}
                                                        className="cm-hover-bg cm-focus flex items-center gap-4 rounded-xl p-4 transition-colors"
                                                    >
                                                        <span className="cm-rank w-6 shrink-0 text-3xl font-extrabold leading-none [font-family:var(--font-display)]">
                                                            {i + 1}
                                                        </span>

                                                        <ArticleThumbnail
                                                            url={a.image?.thumbnail ?? a.image?.url}
                                                            className="h-16 w-16 shrink-0 rounded-lg"
                                                            sizes="64px"
                                                        />

                                                        <span className="min-w-0 flex-1 font-semibold leading-snug">
                                                            <span className="line-clamp-3">{a.title}</span>
                                                        </span>
                                                    </Link>
                                                </li>
                                            ))}
                                        </ol>
                                    </CardContent>
                                </Card>
                            </aside>
                        )}
                    </div>
                </section>
            )}

            {/* Topics */}
            {categories.length > 0 && (
                <section aria-labelledby="topics-title" className="mx-auto max-w-7xl px-4 pt-16 sm:px-6">
                    <h2
                        id="topics-title"
                        className="mb-6 text-2xl font-extrabold tracking-tight [font-family:var(--font-display)] md:text-3xl"
                    >
                        Browse by category
                    </h2>

                    <ul className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
                        {categories.map((t) => (
                            <li key={t.slug} className="h-full">
                                <Link
                                    href={`/category/${t.slug}`}
                                    className="cm-surface cm-border cm-focus flex h-full min-h-24 flex-col overflow-hidden rounded-xl border transition-shadow hover:shadow-md"
                                >
                                    {/* <Cover className="h-2 shrink-0" /> */}
                                    <span className="flex flex-1 items-center p-4">
                                        <span className="line-clamp-2 font-semibold">{t.name}</span>
                                    </span>
                                </Link>
                            </li>
                        ))}
                    </ul>
                </section>
            )}

            {/* Podcast (YouTube), 3 / 2 grid, sits above the newsletter */}
            {/* <PodcastSection episodes={EPISODES} channelUrl={YOUTUBE_CHANNEL_URL} /> */}

            {/* Newsletter (dark band in both themes) */}
            <section
                id="newsletter"
                aria-labelledby="newsletter-title"
                className="mx-auto max-w-7xl scroll-mt-24 px-4 py-16 sm:px-6"
            >
                <div className="relative isolate overflow-hidden rounded-3xl bg-[#0B1626] px-6 py-12 text-white ring-1 ring-white/10 sm:px-12 md:py-16">
                    <div className="absolute inset-0 -z-10 opacity-60" style={GRID} />
                    <div className="absolute -right-24 -top-24 -z-10 h-72 w-72 rounded-full bg-[#D62839]/30 blur-3xl" />
                    <div className="grid items-center gap-8 md:grid-cols-2">
                        <div>
                            <h2
                                id="newsletter-title"
                                className="text-3xl font-extrabold leading-tight tracking-tight [font-family:var(--font-display)] md:text-4xl"
                            >
                                The week in security, in one email
                            </h2>
                            <p className="mt-3 max-w-md text-white/75">
                                Breaches, patches and analysis, sent every Friday. Unsubscribe whenever you like.
                            </p>
                        </div>
                        <form action="/subscribe" method="post" className="flex flex-col gap-3 sm:flex-row">
                            <label htmlFor="email" className="sr-only">
                                Email address
                            </label>
                            <Input
                                id="email"
                                name="email"
                                type="email"
                                required
                                placeholder="you@company.com"
                                className="h-12 border-white/20 bg-white/10 text-white placeholder:text-white/50 focus-visible:ring-white/40 dark:bg-white/10"
                            />
                            <Button type="submit" size="lg" className="cm-btn-brand h-12 px-6">
                                Subscribe
                            </Button>
                        </form>
                    </div>
                </div>
            </section>
        </main>
    );
}

function HomeSkeleton() {
    return (
        <div aria-busy="true">
            <div className="mx-auto max-w-7xl px-4 pt-8 sm:px-6 sm:pt-10">
                <div className="min-h-110 animate-pulse rounded-2xl bg-muted/40 lg:min-h-130" />
            </div>
            <div className="mx-auto max-w-7xl px-4 pt-16 sm:px-6">
                <div className="grid gap-6 md:grid-cols-3">
                    <div className="h-80 animate-pulse rounded-2xl bg-muted/40" />
                    <div className="h-80 animate-pulse rounded-2xl bg-muted/40" />
                    <div className="h-80 animate-pulse rounded-2xl bg-muted/40" />
                </div>
            </div>
        </div>
    );
}
