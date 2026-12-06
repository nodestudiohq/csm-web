import {
    Pagination,
    PaginationContent,
    PaginationEllipsis,
    PaginationItem,
    PaginationLink,
    PaginationNext,
    PaginationPrevious,
} from '@/components/ui/pagination';
import { cn } from '@/lib/utils';

function pageList(current: number, total: number): (number | 'ellipsis')[] {
    const pages = [...new Set([1, total, current - 1, current, current + 1])]
        .filter((p) => p >= 1 && p <= total)
        .sort((a, b) => a - b);

    const out: (number | 'ellipsis')[] = [];
    let prev = 0;
    for (const p of pages) {
        if (p - prev > 1) out.push('ellipsis');
        out.push(p);
        prev = p;
    }
    return out;
}

export function PostsPagination({
    page,
    totalPages,
    baseParams,
}: {
    page: number;
    totalPages: number;
    baseParams: string; // existing filters, e.g. "q=foo&status=DRAFT"
}) {
    if (totalPages <= 1) return null;

    const href = (p: number) => {
        const sp = new URLSearchParams(baseParams);
        if (p > 1) sp.set('page', String(p));
        const qs = sp.toString();
        return qs ? `?${qs}` : '?';
    };

    const prevDisabled = page <= 1;
    const nextDisabled = page >= totalPages;
    const disabled = 'pointer-events-none opacity-50';

    return (
        <Pagination className="mx-0 w-auto">
            <PaginationContent>
                <PaginationItem>
                    <PaginationPrevious
                        href={href(page - 1)}
                        aria-disabled={prevDisabled}
                        tabIndex={prevDisabled ? -1 : undefined}
                        className={cn(prevDisabled && disabled)}
                    />
                </PaginationItem>

                {pageList(page, totalPages).map((p, i) =>
                    p === 'ellipsis' ? (
                        <PaginationItem key={`ellipsis-${i}`}>
                            <PaginationEllipsis />
                        </PaginationItem>
                    ) : (
                        <PaginationItem key={p}>
                            <PaginationLink href={href(p)} isActive={p === page}>
                                {p}
                            </PaginationLink>
                        </PaginationItem>
                    )
                )}

                <PaginationItem>
                    <PaginationNext
                        href={href(page + 1)}
                        aria-disabled={nextDisabled}
                        tabIndex={nextDisabled ? -1 : undefined}
                        className={cn(nextDisabled && disabled)}
                    />
                </PaginationItem>
            </PaginationContent>
        </Pagination>
    );
}
