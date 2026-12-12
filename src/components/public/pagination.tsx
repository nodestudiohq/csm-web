import Link from 'next/link';

type Props = {
    basePath: string; // e.g. `/category/malware`
    page: number;
    totalPages: number;
};

function href(basePath: string, page: number) {
    return page <= 1 ? basePath : `${basePath}?page=${page}`;
}

// 1 … 4 5 [6] 7 8 … 20
function getPages(page: number, total: number): (number | 'gap')[] {
    const set = new Set<number>([1, total, page - 1, page, page + 1]);
    const nums = [...set].filter((n) => n >= 1 && n <= total).sort((a, b) => a - b);
    const out: (number | 'gap')[] = [];
    nums.forEach((n, i) => {
        if (i > 0 && n - nums[i - 1] > 1) out.push('gap');
        out.push(n);
    });
    return out;
}

const base =
    'cm-border cm-focus inline-flex h-10 min-w-10 items-center justify-center rounded-full border px-3 text-sm font-medium';

export function Pagination({ basePath, page, totalPages }: Props) {
    if (totalPages <= 1) return null;

    return (
        <nav aria-label="Pagination" className="mt-12 flex flex-wrap items-center justify-center gap-2">
            {page > 1 ? (
                <Link href={href(basePath, page - 1)} rel="prev" className={`${base} cm-surface cm-hover-fg`}>
                    ← Previous
                </Link>
            ) : (
                <span aria-disabled="true" className={`${base} cm-fg-2 opacity-50`}>
                    ← Previous
                </span>
            )}

            {getPages(page, totalPages).map((p, i) =>
                p === 'gap' ? (
                    <span key={`gap-${i}`} aria-hidden="true" className="cm-fg-2 px-1">
                        …
                    </span>
                ) : p === page ? (
                    <span key={p} aria-current="page" className={`${base} cm-brand-bg font-semibold`}>
                        {p}
                    </span>
                ) : (
                    <Link
                        key={p}
                        href={href(basePath, p)}
                        aria-label={`Page ${p}`}
                        className={`${base} cm-surface cm-hover-fg`}
                    >
                        {p}
                    </Link>
                )
            )}

            {page < totalPages ? (
                <Link href={href(basePath, page + 1)} rel="next" className={`${base} cm-surface cm-hover-fg`}>
                    Next →
                </Link>
            ) : (
                <span aria-disabled="true" className={`${base} cm-fg-2 opacity-50`}>
                    Next →
                </span>
            )}
        </nav>
    );
}
