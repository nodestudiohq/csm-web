'use client';

import { useEffect, useState } from 'react';
import { CircleCheck, FileText, ImageOff, X } from 'lucide-react';
import { isImage, type MediaItem } from '@/lib/media/constants';
import { MediaDetailDialog } from './media-detail-dialog';

export function MediaGrid({ items, total, isFiltered }: { items: MediaItem[]; total: number; isFiltered: boolean }) {
    const [selectedId, setSelectedId] = useState<number | null>(null);
    const [open, setOpen] = useState(false);
    const [notice, setNotice] = useState<string | null>(null);

    useEffect(() => {
        if (!notice) return;
        const t = setTimeout(() => setNotice(null), 5000);
        return () => clearTimeout(t);
    }, [notice]);

    const selected = items.find((i) => i.id === selectedId) ?? null;

    return (
        <div className="space-y-3">
            {notice && (
                <div
                    role="status"
                    className="flex items-center gap-2 rounded-lg border border-green-200 bg-green-50 px-3 py-2.5 text-sm text-green-800 dark:border-green-900 dark:bg-green-950 dark:text-green-300"
                >
                    <CircleCheck className="size-4 shrink-0" />
                    <span className="flex-1">{notice}</span>
                    <button
                        onClick={() => setNotice(null)}
                        aria-label="Dismiss"
                        className="opacity-70 hover:opacity-100"
                    >
                        <X className="size-4" />
                    </button>
                </div>
            )}

            <p className="text-sm text-muted-foreground">
                {total.toLocaleString()} file{total === 1 ? '' : 's'}
            </p>

            {items.length === 0 ? (
                <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed py-16 text-center">
                    <ImageOff className="size-8 text-muted-foreground" />
                    <p className="font-medium">{isFiltered ? 'No files match your search' : 'No files yet'}</p>
                    {!isFiltered && <p className="text-sm text-muted-foreground">Upload your first file above.</p>}
                </div>
            ) : (
                <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6">
                    {items.map((item) => (
                        <li key={item.id}>
                            <button
                                type="button"
                                onClick={() => {
                                    setSelectedId(item.id);
                                    setOpen(true);
                                }}
                                className="group block w-full space-y-1.5 text-left"
                            >
                                <span className="relative flex aspect-square items-center justify-center overflow-hidden rounded-lg border bg-muted transition group-hover:border-primary group-focus-visible:ring-2 group-focus-visible:ring-ring">
                                    {isImage(item.mimeType) ? (
                                        // eslint-disable-next-line @next/next/no-img-element
                                        <img
                                            src={item.thumbUrl ?? '/favicon.ico'}
                                            alt={item.alt ?? item.fileName}
                                            loading="lazy"
                                            className="size-full object-cover"
                                        />
                                    ) : (
                                        <FileText className="size-10 text-muted-foreground" />
                                    )}
                                </span>
                                <span className="block truncate text-xs">{item.fileName}</span>
                            </button>
                        </li>
                    ))}
                </ul>
            )}

            <MediaDetailDialog
                item={selected}
                open={open}
                onOpenChange={setOpen}
                onChanged={(message) => {
                    setOpen(false);
                    setNotice(message);
                }}
            />
        </div>
    );
}
