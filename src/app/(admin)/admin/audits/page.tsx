import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { ScrollText, Search, X } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Pagination } from '@/components/public/pagination';
import { parsePage } from '@/lib/article/helper';
import { AUDIT_PAGE_SIZE, AUDIT_TYPES, listAudits, parseType, type TypeFilter } from './queries';

export const metadata: Metadata = { title: 'Audit log', robots: { index: false } };

type Props = { searchParams: Promise<{ type?: string; q?: string; page?: string }> };

const TABS: TypeFilter[] = ['ALL', ...AUDIT_TYPES];

const VARIANT = {
    LOGIN: 'default',
    LOGOUT: 'secondary',
    CREATE: 'default',
    UPDATE: 'outline',
    DELETE: 'destructive',
    INFO: 'secondary',
} as const;

const fmt = (d: Date) =>
    d.toLocaleString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false,
        timeZone: 'UTC',
    });

const tabHref = (type: TypeFilter, q: string) => {
    const sp = new URLSearchParams();
    if (type !== 'ALL') sp.set('type', type);
    if (q) sp.set('q', q);
    const qs = sp.toString();
    return qs ? `/admin/audits?${qs}` : '/admin/audits';
};

export default function Page({ searchParams }: Props) {
    return (
        <Suspense fallback={<ListSkeleton />}>
            <AuditList searchParams={searchParams} />
        </Suspense>
    );
}

async function AuditList({ searchParams }: Props) {
    const sp = await searchParams;
    const q = (sp.q ?? '').trim().slice(0, 100);
    const type = parseType(sp.type);

    const { items, total, page, totalPages } = await listAudits({
        type,
        q: q || undefined,
        page: parsePage(sp.page),
    });

    // out-of-range page such as ?page=999
    if (items.length === 0 && page > 1) notFound();

    const params: Record<string, string> = {};
    if (type !== 'ALL') params.type = type;
    if (q) params.q = q;

    const from = total === 0 ? 0 : (page - 1) * AUDIT_PAGE_SIZE + 1;
    const to = Math.min(page * AUDIT_PAGE_SIZE, total);

    return (
        <div className="mx-auto w-full space-y-6 p-6">
            <div className="space-y-1">
                <h1 className="text-2xl font-semibold tracking-tight">Audit log</h1>
                <p className="text-sm text-muted-foreground">Sign-ins and changes made in the admin. Times are UTC.</p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
                <nav aria-label="Event type" className="inline-flex flex-wrap gap-1 rounded-lg bg-muted p-1">
                    {TABS.map((t) => (
                        <Link
                            key={t}
                            href={tabHref(t, q)}
                            aria-current={t === type ? 'page' : undefined}
                            className={`rounded-md px-3 py-1.5 text-sm font-medium capitalize transition-colors ${
                                t === type ? 'bg-background shadow-sm' : 'text-muted-foreground hover:text-foreground'
                            }`}
                        >
                            {t === 'ALL' ? 'All' : t.toLowerCase()}
                        </Link>
                    ))}
                </nav>

                <form
                    action="/admin/audits"
                    method="get"
                    role="search"
                    className="flex w-full max-w-sm items-center gap-2"
                >
                    {type !== 'ALL' && <input type="hidden" name="type" value={type} />}
                    <div className="relative flex-1">
                        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                        <Input
                            name="q"
                            defaultValue={q}
                            placeholder="Search message, IP or user…"
                            aria-label="Search audit log"
                            className="pl-9"
                        />
                    </div>
                    <Button type="submit" variant="outline">
                        Search
                    </Button>
                    {q && (
                        <Link
                            href={tabHref(type, '')}
                            aria-label="Clear search"
                            title="Clear search"
                            className="inline-flex size-9 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                        >
                            <X className="size-4" />
                        </Link>
                    )}
                </form>
            </div>

            <div className="overflow-hidden rounded-xl border bg-card shadow-sm">
                <Table>
                    <TableHeader className="bg-muted/50">
                        <TableRow className="hover:bg-transparent">
                            <TableHead className="w-44 pl-4">Time</TableHead>
                            <TableHead className="w-24">Type</TableHead>
                            <TableHead className="w-48">User</TableHead>
                            <TableHead>Message</TableHead>
                            <TableHead className="w-36 pr-4">IP</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {items.length === 0 && (
                            <TableRow className="hover:bg-transparent">
                                <TableCell colSpan={5} className="py-16">
                                    <div className="flex flex-col items-center gap-3 text-center">
                                        <div className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
                                            <ScrollText className="size-5" />
                                        </div>
                                        <p className="font-medium">No events found</p>
                                    </div>
                                </TableCell>
                            </TableRow>
                        )}

                        {items.map((a) => (
                            <TableRow key={a.id}>
                                <TableCell className="py-3 pl-4 align-top text-sm whitespace-nowrap text-muted-foreground tabular-nums">
                                    <time dateTime={a.createdAt.toISOString()}>{fmt(a.createdAt)}</time>
                                </TableCell>
                                <TableCell className="py-3 align-top">
                                    <Badge variant={VARIANT[a.type]} className="text-[10px]">
                                        {a.type}
                                    </Badge>
                                </TableCell>
                                <TableCell className="py-3 align-top">
                                    {a.user ? (
                                        <>
                                            <div className="text-sm font-medium">{a.user.name}</div>
                                            {a.user.email && (
                                                <div className="truncate text-xs text-muted-foreground">
                                                    {a.user.email}
                                                </div>
                                            )}
                                        </>
                                    ) : (
                                        <span className="text-sm text-muted-foreground">Unknown</span>
                                    )}
                                </TableCell>
                                <TableCell className="py-3 align-top">
                                    <p className="max-w-xl text-sm wrap-break-word whitespace-pre-line">{a.message}</p>
                                </TableCell>
                                <TableCell className="py-3 pr-4 align-top font-mono text-xs text-muted-foreground">
                                    {a.ip}
                                </TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>

                {total > 0 && (
                    <div className="border-t bg-muted/30 px-4 py-3 text-sm text-muted-foreground tabular-nums">
                        Showing {from}–{to} of {total}
                    </div>
                )}
            </div>

            <Pagination basePath="/admin/audits" page={page} totalPages={totalPages} />
        </div>
    );
}

function ListSkeleton() {
    return (
        <div aria-busy="true" className="mx-auto w-full max-w-6xl space-y-6 p-6">
            <div className="space-y-2">
                <div className="h-7 w-40 animate-pulse rounded-md bg-muted" />
                <div className="h-4 w-72 animate-pulse rounded-md bg-muted" />
            </div>
            <div className="h-9 w-full max-w-sm animate-pulse rounded-md bg-muted" />
            <div className="divide-y overflow-hidden rounded-xl border">
                {Array.from({ length: 8 }).map((_, i) => (
                    <div key={i} className="h-14 animate-pulse bg-muted/30" />
                ))}
            </div>
        </div>
    );
}
