'use client';

import { useRef, useState } from 'react';
import { ArrowUpRight, Mic, Play } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { youtubeEmbed, youtubeThumb, youtubeWatch } from '@/lib/youtube';
import type { Podcast } from '@/types/podcast.type';
import { SectionHeading } from './section-heading';
import { EmbedGate } from './embed-gate';

const GRID = {
    backgroundImage:
        'linear-gradient(rgba(255,255,255,.07) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.07) 1px,transparent 1px)',
    backgroundSize: '32px 32px',
};

// UTC so it matches the date picked in the admin
const fmtDate = (iso: string) => new Date(iso).toLocaleDateString('en-US', { dateStyle: 'medium', timeZone: 'UTC' });

// The uploaded thumbnail first, the YouTube one otherwise
const thumbSrc = (p: Podcast) => p.thumbnailUrl ?? youtubeThumb(p.youtubeId ?? 'hqdefault', 'hqdefault');

function Thumb({ src, className = '' }: { src: string; className?: string }) {
    const [failed, setFailed] = useState(false);

    return (
        <div
            aria-hidden="true"
            className={`relative overflow-hidden ${className}`}
            style={{ background: 'linear-gradient(140deg,#0B1626 0%,#10383A 55%,#1F7A70 100%)' }}
        >
            <div className="absolute inset-0" style={GRID} />
            {!failed && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                    src={src}
                    alt=""
                    loading="lazy"
                    onError={() => setFailed(true)}
                    className="absolute inset-0 h-full w-full object-cover"
                />
            )}
        </div>
    );
}

export function PodcastSection({ podcasts, channelUrl }: { podcasts: Podcast[]; channelUrl?: string }) {
    const [activeId, setActiveId] = useState(podcasts[0]?.id);
    const [playing, setPlaying] = useState(false);
    const playerRef = useRef<HTMLDivElement>(null);

    const active = podcasts.find((p) => p.id === activeId) ?? podcasts[0];
    if (!active) return null;

    function select(id: number) {
        setActiveId(id);
        setPlaying(true); // choosing an episode starts it
        // on small screens the player is above the list, so bring it into view
        playerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }

    return (
        <section aria-label="The podcast" className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
            <SectionHeading title="The podcast" href="/podcasts" linkText="View all" />

            <div className="grid gap-6 lg:grid-cols-5">
                {/* Featured player */}
                <div className="lg:col-span-3">
                    <div
                        ref={playerRef}
                        className="relative aspect-video scroll-mt-24 overflow-hidden rounded-2xl bg-[#0B1626] shadow-lg"
                    >
                        {playing ? (
                            <EmbedGate
                                provider="YouTube"
                                watchHref={youtubeWatch(active.youtubeId ?? 'hqdefault')}
                                className="absolute inset-0"
                            >
                                <iframe
                                    key={active.id}
                                    src={`${youtubeEmbed(active.youtubeId ?? 'hqdefault')}?autoplay=1&rel=0`}
                                    title={active.title}
                                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                    allowFullScreen
                                    className="absolute inset-0 h-full w-full"
                                />
                            </EmbedGate>
                        ) : (
                            <button
                                type="button"
                                onClick={() => setPlaying(true)}
                                aria-label={`Play ${active.title}`}
                                className="group absolute inset-0 focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-white"
                            >
                                <Thumb src={thumbSrc(active)} className="absolute inset-0 h-full w-full" />
                                <span className="absolute inset-0 bg-linear-to-t from-[#0B1626]/70 via-transparent to-transparent" />
                                <span className="absolute top-1/2 left-1/2 grid h-16 w-16 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-[#D62839] text-white shadow-lg transition-transform group-hover:scale-110">
                                    <Play className="ml-0.5 h-7 w-7 fill-current" aria-hidden="true" />
                                </span>
                            </button>
                        )}
                    </div>

                    <div className="mt-5">
                        <div className="flex flex-wrap items-center gap-3">
                            {active.category && (
                                <Badge variant="secondary" className="cm-surface-2 cm-fg">
                                    {active.category.name}
                                </Badge>
                            )}
                            {active.id === podcasts[0].id && (
                                <Badge className="bg-[#D62839] text-white hover:bg-[#D62839]">Latest</Badge>
                            )}
                            <span className="cm-muted text-sm">{fmtDate(active.createdAt)}</span>
                        </div>

                        <h3 className="mt-3 text-2xl leading-snug font-extrabold tracking-tight [font-family:var(--font-display)] md:text-3xl">
                            {active.title}
                        </h3>

                        {active.description && (
                            <p className="cm-fg-2 mt-2 line-clamp-4 max-w-2xl leading-relaxed whitespace-pre-line">
                                {active.description}
                            </p>
                        )}

                        <a
                            href={youtubeWatch(active.youtubeId ?? 'hqdefault')}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="cm-fg-2 cm-hover-brand mt-3 inline-flex items-center gap-1 text-sm font-medium"
                        >
                            Open on YouTube
                            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                        </a>
                    </div>
                </div>

                {/* Playlist */}
                <div className="cm-surface cm-border cm-fg self-start rounded-2xl border p-2 lg:col-span-2">
                    <div className="flex items-center justify-between px-3 pt-3 pb-2">
                        <h3 className="text-lg font-extrabold [font-family:var(--font-display)]">Latest podcasts</h3>
                        <span className="cm-muted text-xs tabular-nums">{podcasts.length}</span>
                    </div>

                    <ul className="max-h-136 overflow-y-auto pr-1">
                        {podcasts.map((p) => {
                            const isActive = p.id === active.id;
                            return (
                                <li key={p.id}>
                                    <button
                                        type="button"
                                        onClick={() => select(p.id)}
                                        aria-current={isActive ? 'true' : undefined}
                                        className={`cm-focus group flex w-full gap-3 rounded-xl p-3 text-left transition-colors ${
                                            isActive ? 'cm-surface-2' : 'cm-hover-bg'
                                        }`}
                                    >
                                        <div className="relative w-28 shrink-0">
                                            <Thumb src={thumbSrc(p)} className="aspect-video w-full rounded-lg" />
                                            <span
                                                className={`absolute inset-0 grid place-items-center rounded-lg bg-black/35 transition-opacity ${
                                                    isActive ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                                                }`}
                                            >
                                                <Play className="h-5 w-5 fill-white text-white" aria-hidden="true" />
                                            </span>
                                        </div>
                                        <span className="min-w-0">
                                            <span className="line-clamp-2 block text-sm leading-snug font-semibold">
                                                {p.title}
                                            </span>
                                            <span className="cm-muted mt-1 block text-xs">
                                                {isActive ? (
                                                    <span className="cm-brand-text font-semibold">Now showing</span>
                                                ) : (
                                                    <>
                                                        {p.category && p.category.name} · {fmtDate(p.createdAt)}
                                                    </>
                                                )}
                                            </span>
                                        </span>
                                    </button>
                                </li>
                            );
                        })}
                    </ul>
                </div>
            </div>
        </section>
    );
}

export function PodcastEmpty() {
    return (
        <div className="cm-surface cm-border mx-auto my-10 flex max-w-xl flex-col items-center gap-3 rounded-2xl border p-10 text-center">
            <div className="cm-surface-2 grid size-12 place-items-center rounded-full">
                <Mic className="size-5" aria-hidden="true" />
            </div>
            <p className="font-semibold">No podcasts yet</p>
            <p className="cm-fg-2 text-sm">New conversations are on the way. Check back soon.</p>
        </div>
    );
}
