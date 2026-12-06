import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { requireRole } from '@/lib/auth/guards';
import { PAGE_SIZE, type MediaFilter } from '@/lib/media/constants';
import { getMediaPage } from '@/lib/media/queries';
import { MediaGrid } from './media-grid';
import { MediaToolbar } from './media-toolbar';

type Raw = string | string[] | undefined;
export type MediaSearchParams = Promise<{ q?: Raw; type?: Raw; page?: Raw }>;

const first = (v: Raw) => (Array.isArray(v) ? v[0] : v);

export async function MediaLibrary({ searchParams }: { searchParams: MediaSearchParams }) {
    const session = await requireRole(['ADMIN', 'EDITOR', 'AUTHOR']);
    const sp = await searchParams;

    const q = (first(sp.q) ?? '').trim().slice(0, 100);
    const rawType = first(sp.type);
    const type: MediaFilter = rawType === 'image' || rawType === 'document' ? rawType : 'all';
    const page = Math.max(1, parseInt(first(sp.page) ?? '1', 10) || 1);

    // Authors only ever see their own files
    const userId = session.user.role === 'AUTHOR' ? Number(session.user.id) : undefined;

    const { items, total } = await getMediaPage({ q, type, page, userId });
    const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));

    const href = (p: number) => {
        const params = new URLSearchParams();
        if (q) params.set('q', q);
        if (type !== 'all') params.set('type', type);
        if (p > 1) params.set('page', String(p));
        const qs = params.toString();
        return qs ?? `/admin/media?${qs}`;
    };

    // Page number past the end (e.g. after deleting the last item on a page)
    if (page > pages) redirect(href(pages));

    return (
        <div className="space-y-5">
            {/* <MediaUploader /> */}
            <MediaToolbar q={q} type={type} />

            <MediaGrid items={items} total={total} isFiltered={q.length > 0 || type !== 'all'} />

            {pages > 1 && (
                <nav aria-label="Pagination" className="flex items-center justify-between">
                    <p className="text-sm text-muted-foreground">
                        Page {page} of {pages}
                    </p>
                    <div className="flex gap-2">
                        {page > 1 ? (
                            <Button
                                variant="outline"
                                size="sm"
                                nativeButton={false}
                                render={<Link href={href(page - 1)} />}
                            >
                                <ChevronLeft /> Previous
                            </Button>
                        ) : (
                            <Button variant="outline" size="sm" disabled>
                                <ChevronLeft /> Previous
                            </Button>
                        )}
                        {page < pages ? (
                            <Button
                                variant="outline"
                                size="sm"
                                nativeButton={false}
                                render={<Link href={href(page + 1)} />}
                            >
                                Next <ChevronRight />
                            </Button>
                        ) : (
                            <Button variant="outline" size="sm" disabled>
                                Next <ChevronRight />
                            </Button>
                        )}
                    </div>
                </nav>
            )}
        </div>
    );
}
