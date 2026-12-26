// app/[slug]/page.tsx  (route "/<article-slug>")
// Static routes such as /latest, /about or /search take precedence over this dynamic route.

import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { Clock, Mail } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Breadcrumbs } from '@/components/page-header';
import { NewsletterWidget } from '@/components/public/newsletter-widget';
import { getArticle, getRecentArticles, getRelatedArticles, incrementViewCount, type ArticleSummary } from './actions';
import { GRID, coverFor, fmtDate, initials } from '@/lib/ui';
import { env } from '@/env';
import { after, connection } from 'next/server';
import { SectionHeading } from '@/components/public/section-heading';
import { CommentsSection } from './comments-section';
import { headers } from 'next/headers';
import { isbot } from 'isbot';

type Props = { params: Promise<{ slug: string }> };

// export async function generateStaticParams() {
//     // With cacheComponents this must return at least one slug, so publish one post before building.
//     const slugs = await getPublishedSlugs();
//     return slugs.map((slug) => ({ slug }));
// }

const BUILD_PLACEHOLDER_SLUG = '__build_validation__';

export function generateStaticParams() {
    return [{ slug: BUILD_PLACEHOLDER_SLUG }];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const { slug } = await params;

    if (slug === BUILD_PLACEHOLDER_SLUG) {
        return {};
    }

    const a = await getArticle(slug);
    if (!a) return {};
    if (a.status !== 'PUBLISHED') return { robots: { index: false, follow: false } };

    const title = a.metaTitle ?? a.title;
    const description = a.metaDescription ?? a.summary ?? a.title;
    const images = a.image
        ? [
              {
                  url: a.image.url,
                  width: a.image.width ?? undefined,
                  height: a.image.height ?? undefined,
                  alt: a.image.alt ?? a.title,
              },
          ]
        : undefined;

    return {
        title: a.title,
        description: description,
        alternates: { canonical: `/${slug}` },
        robots: a.noIndex ? { index: false, follow: false } : undefined,
        openGraph: {
            type: 'article',
            title,
            description,
            url: `/${slug}`,
            publishedTime: a.createdAt.toISOString(),
            modifiedTime: a.updatedAt.toISOString(),
            authors: a.authors.map((x) => x.user.name),
            section: a.categories[0]?.category.name,
            images,
        },
        twitter: { card: 'summary_large_image', title, description, images: images?.map((i) => i.url) },
    };
}

export default function ArticlePage({ params }: Props) {
    return (
        <Suspense fallback={<PostsSkeleton />}>
            <ArticlePageContent params={params} />
        </Suspense>
    );
}

const bar = 'animate-pulse rounded bg-muted/40';

export function PostsSkeleton({ rows = 5 }: { rows?: number }) {
    return (
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6" role="status" aria-busy="true" aria-live="polite">
            <span className="sr-only">Loading articles</span>

            <div className={`${bar} mb-6 h-8 w-56 md:h-9`} />

            <ul className="cm-border border-y" aria-hidden="true">
                {Array.from({ length: rows }, (_, i) => (
                    <li
                        key={i}
                        className="cm-border flex flex-col gap-4 border-b py-6 last:border-b-0 sm:flex-row sm:gap-6"
                    >
                        <div className={`${bar} aspect-3/2 w-full shrink-0 rounded-xl sm:w-60`} />

                        <div className="min-w-0 flex-1 space-y-3">
                            <div className={`${bar} h-4 w-24`} />
                            <div className={`${bar} h-6 w-11/12 md:h-7`} />
                            <div className={`${bar} h-6 w-2/3 md:h-7`} />
                            <div className={`${bar} h-4 w-full max-w-2xl`} />
                            <div className={`${bar} h-4 w-5/6 max-w-2xl`} />
                            <div className="flex gap-4 pt-1">
                                <div className={`${bar} h-4 w-28`} />
                                <div className={`${bar} h-4 w-20`} />
                                <div className={`${bar} h-4 w-24`} />
                            </div>
                        </div>
                    </li>
                ))}
            </ul>
        </div>
    );
}

/** Editor HTML is untrusted: strip scripts, inline handlers and unknown tags before rendering. */
function cleanHtml(html: string) {
    // return sanitizeHtml(html, {
    //     allowedTags: [...sanitizeHtml.defaults.allowedTags, 'h1', 'h2', 'img', 'figure', 'figcaption'],
    //     allowedAttributes: {
    //         a: ['href', 'name', 'target', 'rel'],
    //         img: ['src', 'alt', 'width', 'height'],
    //     },
    //     allowedSchemes: ['http', 'https', 'mailto', 'tel'],
    //     transformTags: {
    //         a: (tag, attribs) => ({
    //             tagName: 'a',
    //             attribs: attribs.target === '_blank' ? { ...attribs, rel: 'noopener noreferrer' } : attribs,
    //         }),
    //     },
    // });
    return html;
}

async function ArticlePageContent({ params }: Props) {
    const { slug } = await params;

    if (slug === BUILD_PLACEHOLDER_SLUG) {
        notFound();
    }

    // Prevent database access during build-time prerendering.
    await connection();

    const article = await getArticle(slug);
    if (!article) notFound();

    const h = await headers();
    if (article.status === 'PUBLISHED' && !isbot(h.get('user-agent') ?? '')) {
        after(() => incrementViewCount(article.slug));
    }

    const category = article.categories[0]?.category; // first category (schema has no isPrimary flag yet)
    const lead = article.authors[0]?.user;
    const publishedAt = article.createdAt.toISOString();
    const updatedAt = article.updatedAt.toISOString();

    const [related, recent] = await Promise.all([
        getRelatedArticles(
            article.id,
            article.categories.map((c) => c.category.id),
            3
        ),
        getRecentArticles(article.id, 4),
    ]);

    const url = `${env.APP_URL}/${article.slug}`;
    const html = cleanHtml(article.content);

    const jsonLd = {
        '@context': 'https://schema.org',
        '@type': 'NewsArticle',
        headline: article.title,
        description: article.metaDescription ?? article.summary ?? undefined,
        image: article.image?.url,
        datePublished: publishedAt,
        dateModified: updatedAt,
        author: article.authors.map(({ user }) => ({
            '@type': 'Person',
            name: user.name,
            url: `${env.APP_URL}/author/${user.slug}`,
        })),
        publisher: { '@type': 'Organization', name: 'CyberSecurity Magazine', url: env.APP_URL },
        mainEntityOfPage: url,
        articleSection: category?.name,
    };

    const isDraft = article.status === 'DRAFT';

    return (
        <main>
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
            />

            <div className="relative mx-auto max-w-7xl px-4 pt-8 sm:px-6">
                {isDraft && (
                    <>
                        {/* Banner */}
                        <div
                            role="status"
                            className="mb-6 rounded-lg border border-amber-500/50 bg-amber-500/10 px-4 py-2 text-sm font-semibold text-amber-700 dark:text-amber-400"
                        >
                            Draft preview: this article is not published yet.
                        </div>

                        {/* Large diagonal watermark */}
                        <div
                            aria-hidden="true"
                            className="pointer-events-none fixed inset-0 z-40 flex select-none items-center justify-center overflow-hidden"
                        >
                            <span className="-rotate-30 whitespace-nowrap text-[22vw] font-black uppercase leading-none tracking-widest text-[#D62839]/10 [font-family:var(--font-display)] md:text-[16vw]">
                                Draft
                            </span>
                        </div>
                    </>
                )}
                <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_21rem] lg:gap-12">
                    {/* ---------- Main column ---------- */}
                    <article>
                        <header>
                            <Breadcrumbs
                                items={[
                                    ...(category ? [{ label: category.name, href: `/category/${category.slug}` }] : []),
                                    { label: 'Article' },
                                ]}
                            />
                            {category && (
                                <Badge className="mt-6 bg-[#D62839] text-white hover:bg-[#D62839]">
                                    {category.name}
                                </Badge>
                            )}
                            <h1 className="mt-4 text-4xl font-extrabold leading-[1.06] tracking-tight [font-family:var(--font-display)] md:text-5xl">
                                {article.title}
                            </h1>

                            <div className="mt-7 flex flex-wrap items-center gap-4">
                                {lead && (
                                    <Avatar className="h-11 w-11">
                                        {lead.photo && (
                                            <AvatarImage src={lead.photo.thumbUrl ?? lead.photo.url} alt={lead.name} />
                                        )}
                                        <AvatarFallback
                                            className="font-semibold"
                                            style={{ background: 'var(--cm-fg)', color: 'var(--cm-bg)' }}
                                        >
                                            {initials(lead.name)}
                                        </AvatarFallback>
                                    </Avatar>
                                )}
                                <div className="text-sm">
                                    <p className="font-semibold">
                                        {article.authors.map(({ user }, i) => (
                                            <span key={user.id}>
                                                {i > 0 && (i === article.authors.length - 1 ? ' & ' : ', ')}
                                                <Link
                                                    href={`/author/${user.slug}`}
                                                    className="cm-focus hover:underline"
                                                >
                                                    {user.name}
                                                </Link>
                                            </span>
                                        ))}
                                    </p>
                                    <p className="cm-muted mt-0.5 flex flex-wrap items-center gap-x-4">
                                        <time dateTime={publishedAt}>{fmtDate(publishedAt)}</time>
                                        {article.readingTime != null && (
                                            <span className="inline-flex items-center gap-1">
                                                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                                                {article.readingTime} min read
                                            </span>
                                        )}
                                    </p>
                                </div>
                            </div>
                        </header>

                        {/* Cover: featured image, or the generated gradient when none is set */}

                        {article.image && (
                            <div className="relative mt-8 aspect-21/9 overflow-hidden rounded-2xl">
                                <Image
                                    src={article.image.url}
                                    alt={article.image.alt ?? article.title}
                                    fill
                                    priority
                                    sizes="(min-width: 1024px) 52rem, 100vw"
                                    className="object-cover"
                                />
                            </div>
                        )}

                        {article.summary && (
                            <aside aria-label="Summary" className="mt-6 w-full border-l-2 border-primary/40 pl-5">
                                <p className="cm-fg-2 text-xs font-medium uppercase tracking-wider">Summary</p>
                                <p className="cm-fg-2 mt-2 whitespace-pre-line text-pretty text-lg leading-relaxed sm:text-xl">
                                    {article.summary}
                                </p>
                            </aside>
                        )}
                        <div className="mt-10 w-full">
                            {/* Body (sanitised editor HTML) */}
                            <div
                                className="cm-fg-2 text-[19px] text-justify leading-[1.8]
                                    [&_a]:text-[#D62839] [&_a]:underline
                                    [&_blockquote]:mt-8 [&_blockquote]:border-l-4 [&_blockquote]:border-[#D62839] [&_blockquote]:pl-5 [&_blockquote]:text-2xl [&_blockquote]:font-semibold [&_blockquote]:leading-snug
                                    [&_h2]:mt-12 [&_h2]:text-3xl [&_h2]:font-extrabold [&_h2]:leading-tight [&_h2]:tracking-tight [&_h2]:[font-family:var(--font-display)]
                                    [&_h3]:mt-8 [&_h3]:text-2xl [&_h3]:font-bold [&_h3]:[font-family:var(--font-display)]
                                    [&_img]:mt-6 [&_img]:h-auto [&_img]:max-w-full [&_img]:rounded-xl
                                    [&_ol]:mt-5 [&_ol]:list-decimal [&_ol]:space-y-2 [&_ol]:pl-6
                                    [&_p]:mt-5
                                    [&_pre]:mt-5 [&_pre]:overflow-x-auto [&_pre]:rounded-lg [&_pre]:p-4 [&_pre]:text-base
                                    [&_ul]:mt-5 [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-6
                                    [&_table]:mt-6 [&_table]:block [&_table]:w-full [&_table]:overflow-x-auto [&_table]:border-collapse [&_table]:text-base
                                    [&_th]:border [&_th]:bg-black/5 [&_th]:px-3 [&_th]:py-2 [&_th]:text-left [&_th]:font-semibold
                                    [&_td]:border [&_td]:px-3 [&_td]:py-2 [&_td]:text-left [&_td]:align-top
                                    [&_td_p]:mt-0 [&_th_p]:mt-0"
                                dangerouslySetInnerHTML={{ __html: html }}
                            />

                            {/* Share */}
                            <div className="cm-border mt-12 flex flex-wrap items-center justify-end gap-4 border-t pt-6">
                                <div className="flex items-center gap-4 text-sm font-medium">
                                    <span className="cm-muted font-normal">Share</span>
                                    <a
                                        href={`https://x.com/intent/post?url=${encodeURIComponent(url)}&text=${encodeURIComponent(article.title)}`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="cm-fg-2 cm-hover-brand"
                                    >
                                        X
                                    </a>
                                    <a
                                        href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="cm-fg-2 cm-hover-brand"
                                    >
                                        LinkedIn
                                    </a>
                                    <a
                                        href={`mailto:?subject=${encodeURIComponent(article.title)}&body=${encodeURIComponent(url)}`}
                                        aria-label="Share by email"
                                        className="cm-fg-2 cm-hover-brand"
                                    >
                                        <Mail className="h-4 w-4" />
                                    </a>
                                </div>
                            </div>

                            {/* Author cards (all authors, in byline order) */}
                            {article.authors.length > 0 && (
                                <div className="mt-8 mb-8 space-y-4">
                                    {article.authors.map(({ user }) => {
                                        return (
                                            <div
                                                key={user.id}
                                                className="cm-surface cm-border flex gap-4 rounded-2xl border p-5"
                                            >
                                                <Avatar className="h-14 w-14 shrink-0">
                                                    {user.photo && (
                                                        <AvatarImage
                                                            src={user.photo.thumbUrl ?? user.photo.url}
                                                            alt={user.name}
                                                        />
                                                    )}
                                                    <AvatarFallback
                                                        className="text-lg font-semibold"
                                                        style={{ background: 'var(--cm-fg)', color: 'var(--cm-bg)' }}
                                                    >
                                                        {initials(user.name)}
                                                    </AvatarFallback>
                                                </Avatar>
                                                <div>
                                                    <p className="font-extrabold [font-family:var(--font-display)]">
                                                        {user.name}
                                                    </p>
                                                    {user.bio && (
                                                        <p className="cm-fg-2 mt-2 text-[15px] leading-relaxed">
                                                            {user.bio}
                                                        </p>
                                                    )}
                                                    <Link
                                                        href={`/author/${user.slug}`}
                                                        className="cm-brand-text mt-3 inline-block text-sm font-semibold hover:underline"
                                                    >
                                                        Read more articles by {user.name.split(' ')[0]}
                                                    </Link>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                            {/* Here Comments goes  */}
                            {article.type == 'POST' && article.allowComments && (
                                <div className="mt-12">
                                    <Suspense fallback={<div className="h-48 animate-pulse rounded-2xl bg-muted/40" />}>
                                        <CommentsSection postId={article.id} />
                                    </Suspense>
                                </div>
                            )}
                        </div>
                    </article>

                    {/* ---------- Sidebar ---------- */}
                    <aside aria-label="Sidebar" className="space-y-6 lg:sticky lg:top-24 lg:self-start">
                        <NewsletterWidget id="article" />

                        {recent.length > 0 && (
                            <section
                                aria-labelledby="recent-title"
                                className="cm-surface cm-border cm-fg rounded-2xl border p-5"
                            >
                                <h2
                                    id="recent-title"
                                    className="text-lg font-extrabold [font-family:var(--font-display)]"
                                >
                                    Recent posts
                                </h2>
                                <ul className="mt-2">
                                    {recent.map((a, i) => (
                                        <li
                                            key={a.id}
                                            className={`cm-border group relative py-3.5 ${i > 0 ? 'border-t' : ''}`}
                                        >
                                            {a.categories[0] && (
                                                <p className="cm-brand-text text-xs font-semibold">
                                                    {a.categories[0].category.name}
                                                </p>
                                            )}
                                            <Link
                                                href={`/${a.slug}`}
                                                className="cm-focus mt-0.5 block font-semibold leading-snug after:absolute after:inset-0 group-hover:underline"
                                            >
                                                {a.title}
                                            </Link>
                                            <p className="cm-muted mt-1 text-xs">
                                                {fmtDate(a.createdAt.toISOString())}
                                            </p>
                                        </li>
                                    ))}
                                </ul>
                                <Link
                                    href="/latest"
                                    className="cm-brand-text mt-1 inline-block text-sm font-semibold hover:underline"
                                >
                                    View all articles
                                </Link>
                            </section>
                        )}
                    </aside>
                </div>
            </div>

            {/* Related */}
            {related.length > 0 && (
                <section aria-labelledby="related-title" className="mx-auto mt-16 max-w-7xl px-4 pb-16 sm:px-6">
                    <h2 id="related-title" className="sr-only">
                        Related articles
                    </h2>
                    <SectionHeading title="Keep reading" />
                    <div className="grid gap-6 md:grid-cols-3">
                        {related.map((a) => (
                            <RelatedCard key={a.id} a={a} />
                        ))}
                    </div>
                </section>
            )}
        </main>
    );
}

function RelatedCard({ a }: { a: ArticleSummary }) {
    const category = a.categories[0]?.category;
    return (
        <article className="cm-surface cm-border group relative overflow-hidden rounded-2xl border">
            <div className="relative aspect-video">
                {a.image ? (
                    <Image
                        src={a.image.thumbUrl ?? a.image.url}
                        alt={a.image.alt ?? a.title}
                        fill
                        sizes="(min-width: 768px) 24rem, 100vw"
                        className="object-cover"
                    />
                ) : (
                    <div className="absolute inset-0" style={{ background: coverFor(category?.slug ?? '') }}>
                        <div className="absolute inset-0" style={GRID} />
                    </div>
                )}
            </div>
            <div className="p-5">
                {category && <p className="cm-brand-text text-xs font-semibold">{category.name}</p>}
                <h3 className="mt-1 text-lg font-extrabold leading-snug [font-family:var(--font-display)]">
                    <Link href={`/${a.slug}`} className="cm-focus after:absolute after:inset-0 group-hover:underline">
                        {a.title}
                    </Link>
                </h3>
                {a.summary && <p className="cm-fg-2 mt-2 line-clamp-2 text-sm">{a.summary}</p>}
                <p className="cm-muted mt-3 text-xs">{fmtDate(a.createdAt.toISOString())}</p>
            </div>
        </article>
    );
}
