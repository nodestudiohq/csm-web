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
import { getHomeData, type Article } from './actions';
import { Suspense } from 'react';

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

const GRID = {
    backgroundImage:
        'linear-gradient(rgba(255,255,255,.07) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.07) 1px,transparent 1px)',
    backgroundSize: '32px 32px',
};

const coverBg = (slug: string) => COVER[slug] ?? COVER.defence;

const fmtDate = (iso: string) =>
    new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const fmtViews = (n: number) => (n >= 1000 ? `${(n / 1000).toFixed(1)}k` : String(n));
const initials = (name: string) =>
    name
        .split(' ')
        .filter(Boolean)
        .map((p) => p[0])
        .join('')
        .slice(0, 2);

function Cover({ slug, className = '' }: { slug: string; className?: string }) {
    return (
        <div
            aria-hidden="true"
            className={`relative overflow-hidden ${className}`}
            style={{ background: coverBg(slug) }}
        >
            <div className="absolute inset-0" style={GRID} />
        </div>
    );
}

/** CMS photo when present, gradient placeholder otherwise. */
function Thumb({ a, className = '', sizes }: { a: Article; className?: string; sizes: string }) {
    if (!a.image) return <Cover slug={a.category.slug} className={className} />;
    return (
        <div className={`relative overflow-hidden ${className}`}>
            <Image src={a.thumbnail ?? a.image} alt="" fill sizes={sizes} className="object-cover" />
        </div>
    );
}

function Meta({ a, light = false }: { a: Article; light?: boolean }) {
    return (
        <div className={`flex flex-wrap items-center gap-x-4 gap-y-1 text-sm ${light ? 'text-white/75' : 'cm-muted'}`}>
            <span>
                By <span className={`font-medium ${light ? 'text-white' : 'cm-fg'}`}>{a.author.name}</span>
            </span>
            <span>{fmtDate(a.publishedAt)}</span>
            <span className="inline-flex items-center gap-1">
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                {a.readMinutes} min read
            </span>
        </div>
    );
}

function SectionHeading({ title, href, linkText }: { title: string; href?: string; linkText?: string }) {
    return (
        <div className="mb-6 flex items-end justify-between gap-4">
            <h2 className="text-2xl font-extrabold tracking-tight [font-family:var(--font-display)] md:text-3xl">
                {title}
            </h2>
            {href && (
                <Link href={href} className="cm-fg-2 cm-hover-brand inline-flex items-center gap-1 text-sm font-medium">
                    {linkText}
                    <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </Link>
            )}
        </div>
    );
}

/* -------------------------------- page -------------------------------- */

export default function HomePage() {
    return (
        <main>
            <Suspense fallback={<HomeSkeleton />}>
                <HomePageContent />
            </Suspense>

            {/* <PodcastSection episodes={EPISODES} channelUrl={YOUTUBE_CHANNEL_URL} /> */}

            {/* Newsletter section, unchanged */}
        </main>
    );
}

async function HomePageContent() {
    const { lead, latest, featured, mostRead, topics, authors } = await getHomeData();

    return (
        <main>
            {/* Hero */}
            {lead && (
                <section aria-labelledby="lead-title" className="mx-auto max-w-7xl px-4 pt-8 sm:px-6 sm:pt-10">
                    <article
                        className="group relative isolate flex min-h-110 overflow-hidden rounded-2xl text-white lg:min-h-130"
                        style={{ background: coverBg(lead.category.slug) }}
                    >
                        {lead.image && (
                            <Image
                                src={lead.image}
                                alt=""
                                fill
                                priority
                                sizes="(min-width: 1280px) 1216px, 100vw"
                                className="-z-20 object-cover"
                            />
                        )}
                        {!lead.image && <div className="absolute inset-0 -z-10" style={GRID} />}
                        <div className="absolute inset-0 -z-10 bg-linear-to-t from-[#0B1626]/90 via-[#0B1626]/30 to-transparent" />
                        <div className="mt-auto max-w-3xl p-6 sm:p-10">
                            <Badge className="mb-4 bg-[#D62839] text-white hover:bg-[#D62839]">
                                {lead.category.name}
                            </Badge>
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
                            {lead.excerpt && (
                                <p className="mt-4 max-w-2xl text-base leading-relaxed text-white/80 sm:text-lg">
                                    {lead.excerpt}
                                </p>
                            )}
                            <div className="mt-5">
                                <Meta a={lead} light />
                            </div>
                        </div>
                    </article>
                </section>
            )}

            {/* Latest */}
            {latest.length > 0 && (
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
                        {latest.map((a) => (
                            <Card
                                key={a.slug}
                                className="cm-surface cm-border cm-fg group relative gap-0 overflow-hidden rounded-2xl py-0 shadow-sm"
                            >
                                <Thumb a={a} className="h-44" sizes="(min-width: 768px) 33vw, 100vw" />
                                <CardContent className="space-y-3 p-5">
                                    <Badge variant="secondary" className="cm-surface-2 cm-fg">
                                        {a.category.name}
                                    </Badge>
                                    <h3 className="text-xl font-semibold leading-snug [font-family:var(--font-display)]">
                                        <Link
                                            href={`/${a.slug}`}
                                            className="cm-focus after:absolute after:inset-0 group-hover:underline"
                                        >
                                            {a.title}
                                        </Link>
                                    </h3>
                                    {a.excerpt && (
                                        <p className="cm-fg-2 line-clamp-3 text-[15px] leading-relaxed">{a.excerpt}</p>
                                    )}
                                    <Meta a={a} />
                                </CardContent>
                            </Card>
                        ))}
                    </div>
                </section>
            )}

            {/* Featured + most read */}
            {(featured.length > 0 || mostRead.length > 0) && (
                <section className="mx-auto max-w-7xl px-4 pt-16 sm:px-6">
                    <div className="grid gap-10 lg:grid-cols-[1fr_340px]">
                        <div>
                            {featured.length > 0 && (
                                <>
                                    <SectionHeading title="Featured articles" />
                                    <ul className="cm-border border-y">
                                        {featured.map((a) => (
                                            <li
                                                key={a.slug}
                                                className="cm-border group relative flex flex-col gap-4 border-b py-6 last:border-b-0 sm:flex-row sm:gap-6"
                                            >
                                                <Thumb
                                                    a={a}
                                                    className="aspect-3/2 w-full shrink-0 rounded-xl sm:w-60"
                                                    sizes="(min-width: 640px) 240px, 100vw"
                                                />

                                                <div className="min-w-0">
                                                    <p className="cm-brand-text text-sm font-semibold">
                                                        {a.category.name}
                                                    </p>
                                                    <h3 className="mt-1 text-xl font-semibold leading-snug [font-family:var(--font-display)] md:text-2xl">
                                                        <Link
                                                            href={`/${a.slug}`}
                                                            className="cm-focus after:absolute after:inset-0 group-hover:underline"
                                                        >
                                                            {a.title}
                                                        </Link>
                                                    </h3>
                                                    {a.excerpt && <p className="cm-fg-2 mt-2 max-w-2xl">{a.excerpt}</p>}
                                                    <div className="mt-3">
                                                        <Meta a={a} />
                                                    </div>
                                                </div>
                                            </li>
                                        ))}
                                    </ul>
                                </>
                            )}
                        </div>

                        {mostRead.length > 0 && (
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
                                            {mostRead.map((a, i) => (
                                                <li key={a.slug}>
                                                    {i > 0 && <Separator className="cm-line-bg" />}
                                                    <Link
                                                        href={`/${a.slug}`}
                                                        className="cm-hover-bg cm-focus flex gap-4 rounded-xl p-4 transition-colors"
                                                    >
                                                        <span className="cm-rank text-3xl font-extrabold leading-none [font-family:var(--font-display)]">
                                                            {i + 1}
                                                        </span>
                                                        <span>
                                                            <span className="block font-semibold leading-snug">
                                                                {a.title}
                                                            </span>
                                                            <span className="cm-muted mt-1 block text-sm">
                                                                {fmtViews(a.views)} reads
                                                            </span>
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
            {topics.length > 0 && (
                <section aria-labelledby="topics-title" className="mx-auto max-w-7xl px-4 pt-16 sm:px-6">
                    <h2
                        id="topics-title"
                        className="mb-6 text-2xl font-extrabold tracking-tight [font-family:var(--font-display)] md:text-3xl"
                    >
                        Browse by category
                    </h2>
                    <ul className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
                        {topics.map((t) => (
                            <li key={t.slug}>
                                <Link
                                    href={`/category/${t.slug}`}
                                    className="cm-surface cm-border cm-focus block overflow-hidden rounded-xl border transition-shadow hover:shadow-md"
                                >
                                    <Cover slug={t.slug} className="h-2" />
                                    <span className="block p-4">
                                        <span className="block font-semibold">{t.name}</span>
                                        <span className="cm-muted text-sm">{t.count} articles</span>
                                    </span>
                                </Link>
                            </li>
                        ))}
                    </ul>
                </section>
            )}

            {/* Authors */}
            {authors.length > 0 && (
                <section aria-labelledby="authors-title" className="mx-auto max-w-7xl px-4 pt-16 sm:px-6">
                    <h2
                        id="authors-title"
                        className="mb-6 text-2xl font-extrabold tracking-tight [font-family:var(--font-display)] md:text-3xl"
                    >
                        The authors
                    </h2>
                    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                        {authors.map((a) => (
                            <li key={a.slug}>
                                <Link
                                    href={`/author/${a.slug}`}
                                    className="cm-surface cm-border cm-focus flex items-center gap-4 rounded-xl border p-4 transition-shadow hover:shadow-md"
                                >
                                    <Avatar className="h-12 w-12">
                                        {a.photo && <AvatarImage src={a.photo} alt="" />}
                                        <AvatarFallback
                                            className="font-semibold"
                                            style={{ background: 'var(--cm-fg)', color: 'var(--cm-bg)' }}
                                        >
                                            {initials(a.name)}
                                        </AvatarFallback>
                                    </Avatar>
                                    <span className="min-w-0">
                                        <span className="block font-semibold">{a.name}</span>
                                        {a.beat ? (
                                            <span className="cm-muted line-clamp-1 block text-sm">{a.beat}</span>
                                        ) : (
                                            <span className="cm-muted line-clamp-1 block text-sm">Author</span>
                                        )}
                                        <span className="cm-muted block text-sm">{a.count} articles</span>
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
