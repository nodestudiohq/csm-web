import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { ExternalLink, Mail } from 'lucide-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Pagination } from '@/components/public/pagination';
import { parsePage } from '@/lib/article/helper';
import { listNewsletters } from './queries';
import { DeleteButton } from './delete-button';
import { NewsletterDialog } from './newsletter-dialog';
import { Badge } from '@/components/ui/badge';

export const metadata: Metadata = { title: 'Newsletters', robots: { index: false } };

type Props = { searchParams: Promise<{ page?: string }> };

const fmtDate = (d: Date) => d.toLocaleDateString('en-GB', { dateStyle: 'medium', timeZone: 'UTC' });

export default function Page({ searchParams }: Props) {
    return (
        <Suspense fallback={<div className="p-6 text-sm">Loading…</div>}>
            <List searchParams={searchParams} />
        </Suspense>
    );
}

async function List({ searchParams }: Props) {
    const { items, total, page, totalPages } = await listNewsletters(parsePage((await searchParams).page));

    return (
        <div className="mx-auto w-full max-w-6xl space-y-6 p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="space-y-1">
                    <h1 className="text-2xl font-semibold tracking-tight">Newsletters</h1>
                    <p className="text-sm text-muted-foreground">
                        Archive of sent issues. Paste the HTML from Mailchimp and it appears on the website.
                    </p>
                </div>
                <NewsletterDialog />
            </div>

            <div className="overflow-hidden rounded-xl border bg-card shadow-sm">
                <Table>
                    <TableHeader className="bg-muted/50">
                        <TableRow className="hover:bg-transparent">
                            <TableHead className="w-44 pl-4">Date</TableHead>
                            <TableHead>Public page</TableHead>
                            <TableHead className="w-28">Status</TableHead>
                            <TableHead className="w-28 pr-4 text-right">Actions</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {items.length === 0 && (
                            <TableRow className="hover:bg-transparent">
                                <TableCell colSpan={4} className="py-16">
                                    <div className="flex flex-col items-center gap-3 text-center">
                                        <div className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
                                            <Mail className="size-5" />
                                        </div>
                                        <p className="font-medium">No newsletters yet</p>
                                        <NewsletterDialog />
                                    </div>
                                </TableCell>
                            </TableRow>
                        )}

                        {items.map((n) => (
                            <TableRow key={n.id}>
                                <TableCell className="py-3 pl-4 text-sm font-medium tabular-nums">
                                    {fmtDate(n.sentAt)}
                                </TableCell>
                                <TableCell className="py-3">
                                    <Link
                                        href={`/newsletters/${n.slug}`}
                                        target="_blank"
                                        className="inline-flex items-center gap-1 font-mono text-xs text-muted-foreground hover:text-foreground"
                                    >
                                        /newsletters/{n.slug}
                                        <ExternalLink className="size-3" />
                                    </Link>
                                </TableCell>
                                <TableCell className="py-3">
                                    <Badge variant={n.isActive ? 'default' : 'secondary'}>
                                        {n.isActive ? 'Visible' : 'Hidden'}
                                    </Badge>
                                </TableCell>
                                <TableCell className="py-3 pr-4">
                                    <div className="flex justify-end gap-1">
                                        <NewsletterDialog id={n.id} />
                                        <DeleteButton id={n.id} title={fmtDate(n.sentAt)} />
                                    </div>
                                </TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>

                {total > 0 && (
                    <div className="border-t bg-muted/30 px-4 py-3 text-sm text-muted-foreground tabular-nums">
                        {total} {total === 1 ? 'issue' : 'issues'}
                    </div>
                )}
            </div>

            <Pagination basePath="/admin/newsletters" page={page} totalPages={totalPages} />
        </div>
    );
}
