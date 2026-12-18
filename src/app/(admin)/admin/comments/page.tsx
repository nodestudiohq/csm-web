import { Suspense } from 'react';
import Link from 'next/link';
import { MessageSquare, Search, X } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Pagination } from '@/components/public/pagination';
import { parsePage } from '@/lib/article/helper';
import { COMMENTS_PAGE_SIZE, getCommentCounts, listComments, type StatusFilter } from './queries';
import { RowActions } from './row-actions';
import { Metadata } from 'next';

type Props = { searchParams: Promise<{ status?: string; q?: string; page?: string }> };

const TABS: { key: StatusFilter; label: string }[] = [
    { key: 'PENDING', label: 'Pending' },
    { key: 'APPROVED', label: 'Approved' },
    { key: 'SPAM', label: 'Spam' },
    { key: 'ALL', label: 'All' },
];

const fmtDate = (d: Date) => d.toLocaleDateString('en-US', { dateStyle: 'medium', timeZone: 'UTC' });

const tabHref = (status: StatusFilter, q: string) => {
    const sp = new URLSearchParams({ status });
    if (q) sp.set('q', q);
    return `/admin/comments?${sp.toString()}`;
};
export const metadata: Metadata = { title: 'Comments' };
export default function Page({ searchParams }: Props) {
    return (
        <Suspense fallback={<p className="p-6 text-sm">Loading…</p>}>
            <CommentList searchParams={searchParams} />
        </Suspense>
    );
}

async function CommentList({ searchParams }: Props) {
    const sp = await searchParams;
    const q = (sp.q ?? '').trim().slice(0, 100);
    const status = (TABS.find((t) => t.key === sp.status)?.key ?? 'PENDING') as StatusFilter;

    const [{ items, total, page, totalPages }, counts] = await Promise.all([
        listComments({ status, q: q || undefined, page: parsePage(sp.page) }),
        getCommentCounts(),
    ]);

    const countOf = (k: StatusFilter) => (k === 'ALL' ? counts.PENDING + counts.APPROVED + counts.SPAM : counts[k]);

    const params: Record<string, string> = { status };
    if (q) params.q = q;

    return (
        <div className="mx-auto w-full space-y-6 p-6">
            <div className="space-y-1">
                <h1 className="text-2xl font-semibold tracking-tight">Comments</h1>
                <p className="text-muted-foreground text-sm">Review, approve and reply to reader comments.</p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
                <nav aria-label="Comment status" className="bg-muted inline-flex gap-1 rounded-lg p-1">
                    {TABS.map((t) => (
                        <Link
                            key={t.key}
                            href={tabHref(t.key, q)}
                            aria-current={t.key === status ? 'page' : undefined}
                            className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                                t.key === status
                                    ? 'bg-background shadow-sm'
                                    : 'text-muted-foreground hover:text-foreground'
                            }`}
                        >
                            {t.label} <span className="text-muted-foreground tabular-nums">{countOf(t.key)}</span>
                        </Link>
                    ))}
                </nav>

                <form
                    action="/admin/comments"
                    method="get"
                    role="search"
                    className="flex w-full max-w-sm items-center gap-2"
                >
                    <input type="hidden" name="status" value={status} />
                    <div className="relative flex-1">
                        <Search className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" />
                        <Input
                            name="q"
                            defaultValue={q}
                            placeholder="Search name, email or text…"
                            aria-label="Search comments"
                            className="pl-9"
                        />
                    </div>
                    <Button type="submit" variant="outline">
                        Search
                    </Button>
                    {q && (
                        <Link
                            href={tabHref(status, '')}
                            aria-label="Clear search"
                            className="text-muted-foreground hover:bg-muted inline-flex size-9 items-center justify-center rounded-md"
                        >
                            <X className="size-4" />
                        </Link>
                    )}
                </form>
            </div>

            <div className="bg-card overflow-hidden rounded-xl border shadow-sm">
                <Table>
                    <TableHeader className="bg-muted/50">
                        <TableRow className="hover:bg-transparent">
                            <TableHead className="w-56 pl-4">Author</TableHead>
                            <TableHead>Comment</TableHead>
                            <TableHead className="w-28">Status</TableHead>
                            <TableHead className="w-32">Date</TableHead>
                            <TableHead className="w-44 pr-4 text-right">Actions</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {items.length === 0 && (
                            <TableRow className="hover:bg-transparent">
                                <TableCell colSpan={5} className="py-16">
                                    <div className="flex flex-col items-center gap-3 text-center">
                                        <div className="bg-muted text-muted-foreground flex size-12 items-center justify-center rounded-full">
                                            <MessageSquare className="size-5" />
                                        </div>
                                        <p className="font-medium">No comments here</p>
                                    </div>
                                </TableCell>
                            </TableRow>
                        )}

                        {items.map((c) => (
                            <TableRow key={c.id}>
                                <TableCell className="py-3 pl-4 align-top">
                                    <div className="flex items-center gap-1.5 font-medium">
                                        {c.authorName}
                                        {/* {c.isAdmin && <Badge variant="secondary">Editor</Badge>} */}
                                    </div>
                                    <div className="text-muted-foreground text-xs break-all">{c.authorEmail}</div>
                                </TableCell>

                                <TableCell className="py-3 align-top">
                                    <p className="line-clamp-2 max-w-md text-sm wrap-break-word">{c.content}</p>
                                    <div className="text-muted-foreground mt-1 text-xs">
                                        on{' '}
                                        <Link
                                            href={`/${c.post.slug}#comments`}
                                            target="_blank"
                                            className="hover:text-foreground underline-offset-2 hover:underline"
                                        >
                                            {c.post.title}
                                        </Link>
                                        {c.parent && <> · reply to {c.parent.authorName}</>}
                                        {c._count.replies > 0 && (
                                            <>
                                                {' '}
                                                · {c._count.replies} {c._count.replies === 1 ? 'reply' : 'replies'}
                                            </>
                                        )}
                                    </div>
                                </TableCell>

                                <TableCell className="py-3 align-top">
                                    <Badge
                                        variant={
                                            c.status === 'APPROVED'
                                                ? 'default'
                                                : c.status === 'SPAM'
                                                  ? 'destructive'
                                                  : 'secondary'
                                        }
                                    >
                                        {c.status === 'APPROVED'
                                            ? 'Approved'
                                            : c.status === 'SPAM'
                                              ? 'Spam'
                                              : 'Pending'}
                                    </Badge>
                                </TableCell>

                                <TableCell className="text-muted-foreground py-3 align-top text-sm tabular-nums">
                                    {fmtDate(c.createdAt)}
                                </TableCell>

                                <TableCell className="py-3 pr-4 align-top">
                                    <RowActions
                                        id={c.id}
                                        name={c.authorName}
                                        email={c.authorEmail}
                                        body={c.content}
                                        status={c.status}
                                        postTitle={c.post.title}
                                        createdAt={fmtDate(c.createdAt)}
                                    />
                                </TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>

                {total > 0 && (
                    <div className="text-muted-foreground bg-muted/30 border-t px-4 py-3 text-sm tabular-nums">
                        Showing {(page - 1) * COMMENTS_PAGE_SIZE + 1}–{Math.min(page * COMMENTS_PAGE_SIZE, total)} of{' '}
                        {total}
                    </div>
                )}
            </div>

            <Pagination basePath="/admin/comments" page={page} totalPages={totalPages} />
        </div>
    );
}
