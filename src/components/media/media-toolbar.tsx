'use client';

import { useEffect, useRef, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { LoaderCircle, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import type { MediaFilter } from '@/lib/media/constants';

const TYPES: { value: MediaFilter; label: string }[] = [
    { value: 'all', label: 'All' },
    { value: 'image', label: 'Images' },
    { value: 'document', label: 'Documents' },
];

export function MediaToolbar({ q, type }: { q: string; type: MediaFilter }) {
    const router = useRouter();
    const [search, setSearch] = useState(q);
    const [isPending, startTransition] = useTransition();
    const mounted = useRef(false);

    function go(nextQ: string, nextType: MediaFilter) {
        const params = new URLSearchParams();
        if (nextQ) params.set('q', nextQ);
        if (nextType !== 'all') params.set('type', nextType);
        const qs = params.toString();
        startTransition(() => router.replace(qs ?? `/admin/media?${qs}`)); // also resets to page 1
    }

    // Search as you type, after a short pause
    useEffect(() => {
        if (!mounted.current) {
            mounted.current = true;
            return;
        }
        const t = setTimeout(() => go(search.trim(), type), 400);
        return () => clearTimeout(t);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [search]);

    return (
        <div className="flex flex-wrap items-center gap-3">
            <div className="relative w-full sm:w-72">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search files…"
                    aria-label="Search files"
                    className="pl-8"
                />
            </div>

            <div className="flex gap-1" role="group" aria-label="Filter by type">
                {TYPES.map((t) => (
                    <Button
                        key={t.value}
                        size="sm"
                        variant={type === t.value ? 'default' : 'outline'}
                        aria-pressed={type === t.value}
                        onClick={() => go(search.trim(), t.value)}
                    >
                        {t.label}
                    </Button>
                ))}
            </div>

            {isPending && <LoaderCircle className="size-4 animate-spin text-muted-foreground" aria-label="Loading" />}
        </div>
    );
}
