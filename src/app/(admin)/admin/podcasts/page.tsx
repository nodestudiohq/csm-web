import { Suspense } from 'react';
import Link from 'next/link';
import { ExternalLink, Mic, Play, Search, X } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Pagination } from '@/components/public/pagination';
import { parsePage } from '@/lib/article/helper';
import { youtubeThumb, youtubeWatch } from '@/lib/youtube';
import { DeleteButton } from './delete-button';
import { PodcastDialog } from './podcast-dialog';
import { ADMIN_PAGE_SIZE, listCategoryOptions, listPodcasts } from './queries';

export const metadata = { title: 'Podcasts', robots: { index: false } };

type Props = { searchParams: Promise<{ q?: string; page?: string }> };

const fmtDate = (d: Date) => d.toLocaleDateString('en-US', { dateStyle: 'medium', timeZone: 'UTC' });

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

    const [{ items, total, page, totalPages }, categories] = await Promise.all([
        listPodcasts({ q: q || undefined, page: parsePage(sp.page) }),
        listCategoryOptions(),
    ]);

    const from = total === 0 ? 0 : (page - 1) * ADMIN_PAGE_SIZE + 1;
    const to = Math.min(page * ADMIN_PAGE_SIZE, total);

    return (
        <div className="mx-auto w-full max-w-6xl space-y-6 p-6">
            {/* Header */}
            <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="space-y-1">
                    <h1 className="text-2xl font-semibold tracking-tight">Podcasts</h1>
                    <p className="text-sm text-muted-foreground">Manage the episodes shown on the podcast page.</p>
                </div>
                <div className="flex items-center gap-2">
                    <Button variant="outline" render={<Link href="/admin/podcasts/categories" />} nativeButton={false}>
                        Categories
                    </Button>
                    <PodcastDialog categories={categories} />
                </div>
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
                        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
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
                            className="inline-flex size-9 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                        >
                            <X className="size-4" />
                        </Link>
                    )}
                </form>

                <p className="text-sm text-muted-foreground tabular-nums">
                    {total} {total === 1 ? 'episode' : 'episodes'}
                    {q && <> matching “{q}”</>}
                </p>
            </div>

            {/* Table */}
            <div className="overflow-hidden rounded-xl border bg-card shadow-sm">
                <Table>
                    <TableHeader className="bg-muted/50">
                        <TableRow className="hover:bg-transparent">
                            <TableHead className="w-44 pl-4">Video</TableHead>
                            <TableHead>Title</TableHead>
                            <TableHead className="w-32">Category</TableHead>
                            <TableHead className="w-32">Created</TableHead>
                            <TableHead className="w-32">Modified</TableHead>
                            <TableHead className="w-32">Visibility</TableHead>
                            <TableHead className="w-28 pr-4 text-right">Actions</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {items.length === 0 && (
                            <TableRow className="hover:bg-transparent">
                                <TableCell colSpan={5} className="py-16">
                                    <div className="flex flex-col items-center gap-3 text-center">
                                        <div className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
                                            <Mic className="size-5" />
                                        </div>
                                        <div className="space-y-1">
                                            <p className="font-medium">
                                                {q ? 'No podcasts match your search' : 'No podcasts yet'}
                                            </p>
                                            <p className="text-sm text-muted-foreground">
                                                {q ? 'Try a different title or slug.' : 'Add your first episode.'}
                                            </p>
                                        </div>
                                        {!q && <PodcastDialog categories={categories} />}
                                    </div>
                                </TableCell>
                            </TableRow>
                        )}

                        {items.map((p) => {
                            // uploaded thumbnail first, then the YouTube one, then nothing
                            const src =
                                p.thumbnail?.url ?? (p.youtubeId ? youtubeThumb(p.youtubeId, 'mqdefault') : null);

                            const thumb = src ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img
                                    src={src}
                                    alt=""
                                    loading="lazy"
                                    className="aspect-video w-full object-cover transition-transform duration-300 group-hover:scale-105"
                                />
                            ) : (
                                <span className="grid aspect-video w-full place-items-center bg-muted text-muted-foreground">
                                    <Mic className="size-5" />
                                </span>
                            );

                            return (
                                <TableRow key={p.id} className="group">
                                    <TableCell className="py-3 pl-4">
                                        {p.youtubeId ? (
                                            <a
                                                href={youtubeWatch(p.youtubeId)}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                aria-label={`Watch “${p.title}” on YouTube`}
                                                className="relative block w-36 overflow-hidden rounded-lg border"
                                            >
                                                {thumb}
                                                <span className="absolute inset-0 flex items-center justify-center bg-black/0 transition-colors group-hover:bg-black/30">
                                                    <span className="flex size-8 scale-90 items-center justify-center rounded-full bg-white/90 text-black opacity-0 transition group-hover:scale-100 group-hover:opacity-100">
                                                        <Play className="size-3.5 fill-current" />
                                                    </span>
                                                </span>
                                            </a>
                                        ) : (
                                            <div className="relative block w-36 overflow-hidden rounded-lg border">
                                                {thumb}
                                            </div>
                                        )}
                                    </TableCell>

                                    <TableCell className="py-3">
                                        <div className="max-w-md space-y-1.5">
                                            <div className="line-clamp-2 leading-snug font-medium">{p.title}</div>
                                            <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                                                <code className="rounded bg-muted px-1.5 py-0.5 font-mono">
                                                    /{p.slug}
                                                </code>
                                                {p.youtubeId ? (
                                                    <a
                                                        href={youtubeWatch(p.youtubeId)}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="inline-flex items-center gap-1 transition-colors hover:text-foreground"
                                                    >
                                                        YouTube
                                                        <ExternalLink className="size-3" />
                                                    </a>
                                                ) : (
                                                    <span>No video</span>
                                                )}
                                            </div>
                                        </div>
                                    </TableCell>

                                    <TableCell className="py-3 text-sm text-muted-foreground tabular-nums">
                                        {p.category && <Badge variant="secondary">{p.category.name}</Badge>}
                                    </TableCell>
                                    <TableCell className="py-3 text-sm text-muted-foreground tabular-nums">
                                        {fmtDate(p.createdAt)}
                                    </TableCell>
                                    <TableCell className="py-3 text-sm text-muted-foreground tabular-nums">
                                        {fmtDate(p.updatedAt)}
                                    </TableCell>
                                    <TableCell className="py-3 text-sm text-muted-foreground tabular-nums">
                                        {!p.isPublic ? (
                                            <Badge variant="outline">Private</Badge>
                                        ) : (
                                            <Badge variant="secondary">Public</Badge>
                                        )}
                                    </TableCell>

                                    <TableCell className="py-3 pr-4">
                                        <div className="flex justify-end gap-1">
                                            <PodcastDialog
                                                categories={categories}
                                                podcast={{
                                                    id: p.id,
                                                    title: p.title,
                                                    slug: p.slug,
                                                    description: p.description,
                                                    youtubeId: p.youtubeId,
                                                    categoryId: p.categoryId,
                                                    thumbnail: p.thumbnail
                                                        ? {
                                                              ...p.thumbnail,
                                                              createdAt: p.thumbnail.createdAt.toISOString(),
                                                          }
                                                        : null,
                                                    isPublic: p.isPublic,
                                                    createdAt: p.createdAt.toISOString().slice(0, 10),
                                                }}
                                            />
                                            <DeleteButton id={p.id} title={p.title} />
                                        </div>
                                    </TableCell>
                                </TableRow>
                            );
                        })}
                    </TableBody>
                </Table>

                {total > 0 && (
                    <div className="border-t bg-muted/30 px-4 py-3 text-sm text-muted-foreground tabular-nums">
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
                    <div className="h-7 w-40 animate-pulse rounded-md bg-muted" />
                    <div className="h-4 w-72 animate-pulse rounded-md bg-muted" />
                </div>
                <div className="h-9 w-40 animate-pulse rounded-md bg-muted" />
            </div>
            <div className="h-9 w-full max-w-sm animate-pulse rounded-md bg-muted" />
            <div className="divide-y overflow-hidden rounded-xl border">
                {Array.from({ length: 5 }).map((_, i) => (
                    <div key={i} className="flex items-center gap-4 p-4">
                        <div className="aspect-video w-36 animate-pulse rounded-lg bg-muted" />
                        <div className="flex-1 space-y-2">
                            <div className="h-4 w-2/3 animate-pulse rounded bg-muted" />
                            <div className="h-3 w-1/4 animate-pulse rounded bg-muted" />
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}
