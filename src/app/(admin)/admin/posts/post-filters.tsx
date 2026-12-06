'use client';

import { useEffect, useState, useTransition } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Search, X } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

// Base UI's <Select.Value> shows the raw value unless it can look up a label,
// so the label map is passed to the root via `items` and reused for the options.
const STATUS_ITEMS = {
    all: 'All statuses',
    DRAFT: 'Draft',
    SCHEDULED: 'Scheduled',
    PUBLISHED: 'Published',
    DELETED: 'Trash',
};

const TYPE_ITEMS = {
    all: 'All types',
    POST: 'Post',
    PAGE: 'Page',
};

export function PostsFilters() {
    const router = useRouter();
    const pathname = usePathname();
    const params = useSearchParams();
    const [isPending, startTransition] = useTransition();

    const [q, setQ] = useState(params.get('q') ?? '');
    const status = params.get('status') ?? 'all';
    const type = params.get('type') ?? 'all';
    const hasFilters = Boolean(q || params.get('status') || params.get('type'));

    function update(next: Record<string, string | null>) {
        const sp = new URLSearchParams(params.toString());
        for (const [key, value] of Object.entries(next)) {
            if (value && value !== 'all') sp.set(key, value);
            else sp.delete(key);
        }
        sp.delete('page'); // any filter change returns to page 1
        const qs = sp.toString();
        startTransition(() => router.replace(qs ? `${pathname}?${qs}` : pathname));
    }

    // Debounced search
    useEffect(() => {
        const t = setTimeout(() => {
            const next = q.trim();
            if ((params.get('q') ?? '') !== next) update({ q: next || null });
        }, 350);
        return () => clearTimeout(t);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [q]);

    return (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center" aria-busy={isPending}>
            <div className="relative w-full sm:max-w-xs">
                <Search className="absolute left-2.5 top-2.5 size-4 text-muted-foreground" />
                <Input
                    value={q}
                    onChange={(e) => setQ(e.target.value)}
                    placeholder="Search title or slug…"
                    className="pl-8"
                />
            </div>

            <Select items={STATUS_ITEMS} value={status} onValueChange={(v) => update({ status: v })}>
                <SelectTrigger className="w-full sm:w-40">
                    <SelectValue />
                </SelectTrigger>
                <SelectContent>
                    {Object.entries(STATUS_ITEMS).map(([value, label]) => (
                        <SelectItem key={value} value={value}>
                            {label}
                        </SelectItem>
                    ))}
                </SelectContent>
            </Select>

            <Select items={TYPE_ITEMS} value={type} onValueChange={(v) => update({ type: v })}>
                <SelectTrigger className="w-full sm:w-35">
                    <SelectValue />
                </SelectTrigger>
                <SelectContent>
                    {Object.entries(TYPE_ITEMS).map(([value, label]) => (
                        <SelectItem key={value} value={value}>
                            {label}
                        </SelectItem>
                    ))}
                </SelectContent>
            </Select>

            {hasFilters && (
                <Button
                    variant="ghost"
                    onClick={() => {
                        setQ('');
                        startTransition(() => router.replace(pathname));
                    }}
                >
                    <X className="size-4" />
                    Reset
                </Button>
            )}
        </div>
    );
}
