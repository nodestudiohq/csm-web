import { Suspense } from 'react';
import Link from 'next/link';
import { ExternalLink, Mic, Play, Search, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Pagination } from '@/components/public/pagination';
import { parsePage } from '@/lib/article/helper';
import { youtubeThumb, youtubeWatch } from '@/lib/youtube';
import { ADMIN_PAGE_SIZE, listPodcasts } from './queries';
import { DeleteButton } from './delete-button';
import { PodcastDialog } from './podcast-dialog';

type Props = { searchParams: Promise<{ q?: string; page?: string }> };
const fmtDate = (d: Date) => d.toLocaleDateString('en-US', { dateStyle: 'medium', timeZone: 'UTC' });

export const metadata = { title: 'Podcasts' };
export default function Page({ searchParams }: Props) {
    return (
        <Suspense fallback={<ListSkeleton />}>
            <PodcastList searchParams={searchParams} />
        </Suspense>
    );
}

async function PodcastList({ searchParams }: Props) {
    const sp = await searchParams;
    const q = (sp.q ?? '').trim().slice(0, 100);
    const { items, total, page, totalPages } = await listPodcasts({ q: q || undefined, page: parsePage(sp.page) });

    const from = total === 0 ? 0 : (page - 1) * ADMIN_PAGE_SIZE + 1;
    const to = Math.min(page * ADMIN_PAGE_SIZE, total);

    return (
        <div className="mx-auto w-full max-w-6xl space-y-6 p-6">
            {/* Header */}
            <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="space-y-1">
                    <h1 className="text-2xl font-semibold tracking-tight">Podcasts</h1>
                    <p className="text-muted-foreground text-sm">
                        Manage the YouTube episodes shown on the podcast page.
                    </p>
                </div>
                <PodcastDialog />
            </div>

            {/* Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-3">
                <form
                    action="/admin/podcasts"
                    method="get"
                    role="search"
                    className="flex w-full max-w-sm items-center gap-2"
                >
                    <div className="relative flex-1">
                        <Search className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" />
                        <Input
                            name="q"
                            defaultValue={q}
                            placeholder="Search by title or slug…"
                            aria-label="Search podcasts"
                            className="pl-9"
                        />
                    </div>
                    <Button type="submit" variant="outline">
                        Search
                    </Button>
                    {q && (
                        <Link
                            href="/admin/podcasts"
                            aria-label="Clear search"
                            title="Clear search"
                            className="text-muted-foreground hover:bg-muted hover:text-foreground inline-flex size-9 items-center justify-center rounded-md transition-colors"
                        >
                            <X className="size-4" />
                        </Link>
                    )}
                </form>

                <p className="text-muted-foreground text-sm tabular-nums">
                    {total} {total === 1 ? 'episode' : 'episodes'}
                    {q && <> matching “{q}”</>}
                </p>
            </div>

            {/* Table */}
            <div className="bg-card overflow-hidden rounded-xl border shadow-sm">
                <Table>
                    <TableHeader className="bg-muted/50">
                        <TableRow className="hover:bg-transparent">
                            <TableHead className="w-44 pl-4">Video</TableHead>
                            <TableHead>Title</TableHead>
                            <TableHead className="w-36">Created</TableHead>
                            <TableHead className="w-36">Modified</TableHead>
                            <TableHead className="w-28 pr-4 text-right">Actions</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {items.length === 0 && (
                            <TableRow className="hover:bg-transparent">
                                <TableCell colSpan={4} className="py-16">
                                    <div className="flex flex-col items-center gap-3 text-center">
                                        <div className="bg-muted text-muted-foreground flex size-12 items-center justify-center rounded-full">
                                            <Mic className="size-5" />
                                        </div>
                                        <div className="space-y-1">
                                            <p className="font-medium">
                                                {q ? 'No podcasts match your search' : 'No podcasts yet'}
                                            </p>
                                            <p className="text-muted-foreground text-sm">
                                                {q
                                                    ? 'Try a different title or slug.'
                                                    : 'Add your first episode from a YouTube link.'}
                                            </p>
                                        </div>
                                        {!q && <PodcastDialog />}
                                    </div>
                                </TableCell>
                            </TableRow>
                        )}

                        {items.map((p) => (
                            <TableRow key={p.id} className="group">
                                <TableCell className="py-3 pl-4">
                                    <a
                                        href={youtubeWatch(p.youtubeId)}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        aria-label={`Watch “${p.title}” on YouTube`}
                                        className="relative block w-36 overflow-hidden rounded-lg border"
                                    >
                                        {/* eslint-disable-next-line @next/next/no-img-element */}
                                        <img
                                            src={youtubeThumb(p.youtubeId, 'mqdefault')}
                                            alt=""
                                            loading="lazy"
                                            className="aspect-video w-full object-cover transition-transform duration-300 group-hover:scale-105"
                                        />
                                        <span className="absolute inset-0 flex items-center justify-center bg-black/0 transition-colors group-hover:bg-black/30">
                                            <span className="flex size-8 scale-90 items-center justify-center rounded-full bg-white/90 text-black opacity-0 transition group-hover:scale-100 group-hover:opacity-100">
                                                <Play className="size-3.5 fill-current" />
                                            </span>
                                        </span>
                                    </a>
                                </TableCell>

                                <TableCell className="py-3">
                                    <div className="max-w-md space-y-1">
                                        <div className="line-clamp-2 leading-snug font-medium">{p.title}</div>
                                        <div className="text-muted-foreground flex items-center gap-1.5 text-xs">
                                            <code className="bg-muted rounded px-1.5 py-0.5 font-mono">/{p.slug}</code>
                                            <a
                                                href={youtubeWatch(p.youtubeId)}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="hover:text-foreground inline-flex items-center gap-1 transition-colors"
                                            >
                                                YouTube
                                                <ExternalLink className="size-3" />
                                            </a>
                                        </div>
                                    </div>
                                </TableCell>

                                <TableCell className="text-muted-foreground py-3 text-sm tabular-nums">
                                    {fmtDate(p.createdAt)}
                                </TableCell>
                                <TableCell className="text-muted-foreground py-3 text-sm tabular-nums">
                                    {fmtDate(p.updatedAt)}
                                </TableCell>

                                <TableCell className="py-3 pr-4">
                                    <div className="flex justify-end gap-1">
                                        <PodcastDialog
                                            podcast={{
                                                id: p.id,
                                                title: p.title,
                                                slug: p.slug,
                                                youtubeId: p.youtubeId,
                                                createdAt: p.createdAt.toISOString().slice(0, 10),
                                                updatedAt: p.updatedAt.toISOString().slice(0, 10),
                                            }}
                                        />
                                        <DeleteButton id={p.id} title={p.title} />
                                    </div>
                                </TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>

                {total > 0 && (
                    <div className="text-muted-foreground bg-muted/30 border-t px-4 py-3 text-sm tabular-nums">
                        Showing {from}–{to} of {total}
                    </div>
                )}
            </div>

            <Pagination basePath="/admin/podcasts" page={page} totalPages={totalPages} />
        </div>
    );
}

function ListSkeleton() {
    return (
        <div aria-busy="true" className="mx-auto w-full max-w-6xl space-y-6 p-6">
            <div className="flex items-start justify-between">
                <div className="space-y-2">
                    <div className="bg-muted h-7 w-40 animate-pulse rounded-md" />
                    <div className="bg-muted h-4 w-72 animate-pulse rounded-md" />
                </div>
                <div className="bg-muted h-9 w-32 animate-pulse rounded-md" />
            </div>
            <div className="bg-muted h-9 w-full max-w-sm animate-pulse rounded-md" />
            <div className="divide-y overflow-hidden rounded-xl border">
                {Array.from({ length: 5 }).map((_, i) => (
                    <div key={i} className="flex items-center gap-4 p-4">
                        <div className="bg-muted aspect-video w-36 animate-pulse rounded-lg" />
                        <div className="flex-1 space-y-2">
                            <div className="bg-muted h-4 w-2/3 animate-pulse rounded" />
                            <div className="bg-muted h-3 w-1/4 animate-pulse rounded" />
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}
