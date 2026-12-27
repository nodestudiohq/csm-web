import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { PageHeader } from '@/components/page-header';
import { NewsletterBand } from '@/components/public/newsletter-band';
import { NewsletterFrame } from '@/components/public/newsletter-frame';
import { fmtLong, newsletterTitle, prepareForEmbed } from '@/lib/newsletter';
import { getNewsletter } from '../actions';

type Props = { params: Promise<{ slug: string }> };

const BUILD_PLACEHOLDER_SLUG = '__build_validation__';

export function generateStaticParams() {
    return [{ slug: BUILD_PLACEHOLDER_SLUG }];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const { slug } = await params;
    if (slug === BUILD_PLACEHOLDER_SLUG) return {};

    const n = await getNewsletter(slug);
    if (!n) return {};

    const title = newsletterTitle(n.sentAt);
    const description = `CyberSecurity Magazine weekly briefing, ${fmtLong(n.sentAt)}.`;
    return {
        title,
        description,
        alternates: { canonical: `/newsletters/${slug}` },
        openGraph: { title: `${title} | CyberSecurity Magazine`, description, url: `/newsletters/${slug}` },
    };
}

export default function Page({ params }: Props) {
    return (
        <main>
            <Suspense fallback={<div className="mx-auto h-96 max-w-4xl animate-pulse px-4 py-10 sm:px-6" />}>
                <Content params={params} />
            </Suspense>
        </main>
    );
}

async function Content({ params }: Props) {
    const { slug } = await params;
    if (slug === BUILD_PLACEHOLDER_SLUG) notFound();

    const n = await getNewsletter(slug);
    if (!n) notFound();

    const title = newsletterTitle(n.sentAt);

    return (
        <>
            <PageHeader
                crumbs={[{ label: 'Newsletters', href: '/newsletters' }, { label: fmtLong(n.sentAt) }]}
                title={title}
                description={`Sent on ${fmtLong(n.sentAt)}`}
            />

            <section className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
                {/* emails are designed on white, so the frame stays white in dark mode too */}
                <div className="cm-border overflow-hidden rounded-2xl border bg-white shadow-sm">
                    <NewsletterFrame html={prepareForEmbed(n.content, title)} title={title} />
                </div>
            </section>

            <NewsletterBand />
        </>
    );
}
