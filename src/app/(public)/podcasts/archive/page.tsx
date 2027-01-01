import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft, ExternalLink } from 'lucide-react';
import { PageHeader } from '@/components/page-header';
import { NewsletterBand } from '@/components/public/newsletter-band';
import { ARCHIVE, type ArchiveEpisode, type ArchiveShow } from './episodes';
import { EmbedGate } from '@/components/public/embed-gate';

const DESCRIPTION =
    'Past episodes of the Cybersecurity Magazine podcast and the Crucial Tech podcast: interviews and discussions on security, standards, AI and more.';

export const metadata: Metadata = {
    title: 'Podcast archive',
    description: DESCRIPTION,
    alternates: { canonical: '/podcasts/archive' },
    openGraph: {
        title: 'Podcast archive | CyberSecurity Magazine',
        description: DESCRIPTION,
        url: '/podcasts/archive',
    },
};

const total = ARCHIVE.reduce((n, s) => n + s.episodes.length, 0);

export default function Page() {
    return (
        <main>
            <PageHeader
                crumbs={[{ label: 'Podcast', href: '/podcasts' }, { label: 'Archive' }]}
                title="Podcast archive"
                description={`${total} earlier episodes. ${DESCRIPTION}`}
            >
                <nav aria-label="Jump to a show" className="flex flex-wrap gap-2">
                    {ARCHIVE.map((s) => (
                        <a
                            key={s.key}
                            href={`#${s.key}`}
                            className="cm-surface cm-border cm-fg-2 cm-hover-fg cm-focus inline-block rounded-full border px-3.5 py-1.5 text-sm font-medium"
                        >
                            {s.name} <span className="opacity-60">({s.episodes.length})</span>
                        </a>
                    ))}
                </nav>
            </PageHeader>

            <div className="mx-auto max-w-4xl space-y-14 px-4 py-10 sm:px-6">
                <Link
                    href="/podcasts"
                    className="cm-fg-2 cm-hover-brand inline-flex items-center gap-1 text-sm font-medium"
                >
                    <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                    Latest episodes
                </Link>

                {ARCHIVE.map((show) => (
                    <Show key={show.key} show={show} />
                ))}
            </div>

            <NewsletterBand />
        </main>
    );
}

function Show({ show }: { show: ArchiveShow }) {
    return (
        <section id={show.key} aria-labelledby={`${show.key}-title`} className="scroll-mt-24">
            <h2
                id={`${show.key}-title`}
                className="text-2xl font-extrabold tracking-tight [font-family:var(--font-display)] md:text-3xl"
            >
                {show.name}
            </h2>
            <p className="cm-fg-2 mt-1">{show.blurb}</p>

            <ul className="mt-6 space-y-5">
                {show.episodes.map((e) => (
                    <li key={e.title}>
                        <Episode show={show} e={e} />
                    </li>
                ))}
            </ul>
        </section>
    );
}

function Episode({ show, e }: { show: ArchiveShow; e: ArchiveEpisode }) {
    return (
        <article className="cm-surface cm-border rounded-2xl border p-5 sm:p-6">
            <h3 className="text-lg leading-snug font-extrabold tracking-tight [font-family:var(--font-display)] sm:text-xl">
                {e.title}
            </h3>

            <div className="cm-fg-2 mt-3 space-y-3 text-[15px] leading-relaxed">
                {e.description.map((p, i) => (
                    <p key={i}>{p}</p>
                ))}
            </div>

            {e.links && e.links.length > 0 && (
                <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm">
                    {e.links.map((l) => (
                        <li key={l.href}>
                            <a
                                href={l.href}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="cm-brand-text inline-flex items-center gap-1 font-semibold hover:underline"
                            >
                                {l.label}
                                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                            </a>
                        </li>
                    ))}
                </ul>
            )}

            {e.embed && (
                <EmbedGate provider="Anchor" className="mt-5 min-h-25.5 rounded-lg py-4">
                    <iframe
                        src={`https://anchor.fm/${show.anchor}/embed/episodes/${e.embed}`}
                        title={`Audio player: ${e.title}`}
                        loading="lazy"
                        width="100%"
                        height="102"
                        className="mt-5 block w-full rounded-lg border-0"
                    />
                </EmbedGate>
            )}
        </article>
    );
}
