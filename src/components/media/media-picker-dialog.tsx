'use client';

import * as React from 'react';
import Image from 'next/image';

import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Checkbox } from '@/components/ui/checkbox';

import { Upload, Search, Check, Loader2, ImageIcon, FileText, Trash2, ExternalLink } from 'lucide-react';

export type Media = {
    id: number;
    fileName: string;
    key: string;
    url: string;
    thumbUrl: string | null;
    mimeType: string;
    size: number;
    width: number | null;
    height: number | null;
    alt: string | null;
    createdAt: string;
};

type MediaPickerDialogProps = {
    open: boolean;
    onOpenChange: (open: boolean) => void;

    multiple?: boolean;

    onSelect: (media: Media | Media[]) => void;

    title?: string;
};

function isPdf(media: Media) {
    return media.mimeType === 'application/pdf';
}

function isImage(media: Media) {
    return media.mimeType.startsWith('image/');
}

export function MediaPickerDialog({
    open,
    onOpenChange,
    multiple = false,
    onSelect,
    title = 'Select media',
}: MediaPickerDialogProps) {
    const [items, setItems] = React.useState<Media[]>([]);
    const [selected, setSelected] = React.useState<Set<number>>(new Set());
    const [activeId, setActiveId] = React.useState<number | null>(null);

    const [loading, setLoading] = React.useState(false);
    const [uploading, setUploading] = React.useState(false);
    const [deleting, setDeleting] = React.useState(false);

    const [search, setSearch] = React.useState('');
    const [debouncedSearch, setDebouncedSearch] = React.useState('');

    const fileInputRef = React.useRef<HTMLInputElement>(null);

    const busy = uploading || deleting;

    // Debounce the search input so we don't fetch on every keystroke
    React.useEffect(() => {
        const timeout = setTimeout(() => setDebouncedSearch(search), 300);

        return () => clearTimeout(timeout);
    }, [search]);

    const loadMedia = React.useCallback(async () => {
        setLoading(true);

        try {
            const params = new URLSearchParams({
                page: '1',
                limit: '60',
            });

            if (debouncedSearch.trim()) {
                params.set('search', debouncedSearch.trim());
            }

            const response = await fetch(`/api/media?${params.toString()}`, {
                cache: 'no-store',
            });

            if (!response.ok) {
                throw new Error('Failed to load media.');
            }

            const data = await response.json();

            setItems(data.items);
        } catch (error) {
            console.error(error);
        } finally {
            setLoading(false);
        }
    }, [debouncedSearch]);

    React.useEffect(() => {
        if (!open) return;

        loadMedia();
    }, [open, loadMedia]);

    // Reset selection whenever the dialog closes
    React.useEffect(() => {
        if (!open) {
            setSelected(new Set());
            setActiveId(null);
        }
    }, [open]);

    // If switched to single mode, keep only one selected item
    React.useEffect(() => {
        if (!multiple && selected.size > 1) {
            setSelected(new Set([Array.from(selected)[0]]));
        }
    }, [multiple, selected]);

    const activeMedia = React.useMemo(() => items.find((item) => item.id === activeId) ?? null, [items, activeId]);

    function toggleSelection(media: Media) {
        setActiveId(media.id);

        setSelected((previous) => {
            const next = new Set(previous);

            if (next.has(media.id)) {
                next.delete(media.id);
            } else {
                if (!multiple) {
                    next.clear();
                }

                next.add(media.id);
            }

            return next;
        });
    }

    async function uploadFiles(event: React.ChangeEvent<HTMLInputElement>) {
        const files = Array.from(event.target.files ?? []);

        if (!files.length) return;

        setUploading(true);

        try {
            for (const file of files) {
                await uploadFile(file);
            }

            await loadMedia();
        } catch (error) {
            console.error(error);

            alert(error instanceof Error ? error.message : 'Upload failed.');
        } finally {
            setUploading(false);

            if (fileInputRef.current) {
                fileInputRef.current.value = '';
            }
        }
    }

    async function uploadFile(file: File) {
        const isImageFile = file.type.startsWith('image/');
        const isPdfFile = file.type === 'application/pdf';

        if (!isImageFile && !isPdfFile) {
            throw new Error(`${file.name}: Only image and PDF files are allowed.`);
        }

        // 1. Get presigned POST
        const createResponse = await fetch('/api/media', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                fileName: file.name,
                mimeType: file.type,
                size: file.size,
            }),
        });

        const createData = await createResponse.json();

        if (!createResponse.ok) {
            throw new Error(createData.message ?? 'Unable to create upload.');
        }

        const { url, fields, key } = createData.upload;

        // 2. Upload directly to S3
        const formData = new FormData();

        for (const [name, value] of Object.entries(fields)) {
            formData.append(name, String(value));
        }

        formData.append('file', file);

        const uploadResponse = await fetch(url, {
            method: 'POST',
            body: formData,
        });

        if (!uploadResponse.ok) {
            throw new Error(`${file.name}: S3 upload failed.`);
        }

        // 3. Finalize on our server
        const completeResponse = await fetch('/api/media/complete', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                key,
                fileName: file.name,
            }),
        });

        const media = await completeResponse.json();

        if (!completeResponse.ok) {
            throw new Error(media.message ?? 'Unable to finalize upload.');
        }

        return media as Media;
    }

    /**
     * Deletes one or more media items through DELETE /api/media/:id.
     * Items that were deleted successfully are removed from the UI even if
     * another one in the same batch fails.
     */
    async function deleteItems(targets: Media[]) {
        if (!targets.length || deleting) return;

        const message =
            targets.length === 1
                ? `Permanently delete "${targets[0].fileName}"? This cannot be undone.`
                : `Permanently delete ${targets.length} files? This cannot be undone.`;

        if (!window.confirm(message)) return;

        setDeleting(true);

        const deletedIds = new Set<number>();
        const errors: string[] = [];

        for (const media of targets) {
            try {
                const response = await fetch(`/api/media/${media.id}`, {
                    method: 'DELETE',
                });

                if (!response.ok) {
                    const data = await response.json().catch(() => null);

                    throw new Error(data?.message ?? 'Unable to delete.');
                }

                deletedIds.add(media.id);
            } catch (error) {
                console.error(error);

                errors.push(`${media.fileName}: ${error instanceof Error ? error.message : 'Unable to delete.'}`);
            }
        }

        if (deletedIds.size > 0) {
            setItems((previous) => previous.filter((item) => !deletedIds.has(item.id)));

            setSelected((previous) => {
                const next = new Set(previous);

                deletedIds.forEach((id) => next.delete(id));

                return next;
            });

            setActiveId((previous) => (previous !== null && deletedIds.has(previous) ? null : previous));
        }

        setDeleting(false);

        if (errors.length > 0) {
            alert(errors.join('\n'));
        }
    }

    function confirmSelection() {
        const selectedItems = items.filter((item) => selected.has(item.id));

        if (!selectedItems.length) {
            return;
        }

        if (multiple) {
            onSelect(selectedItems);
        } else {
            onSelect(selectedItems[0]);
        }

        onOpenChange(false);
    }

    const selectedItems = items.filter((item) => selected.has(item.id));

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            {/*
                sm:max-w-none cancels shadcn's default `sm:max-w-lg`,
                which otherwise wins over any max-w-* class at sm and up.
            */}
            <DialogContent className="flex h-[90vh] w-[96vw] max-w-none flex-col gap-0 overflow-hidden p-0 sm:max-w-none lg:w-[92vw] lg:max-w-350">
                <DialogHeader className="px-6 py-4">
                    <DialogTitle>{title}</DialogTitle>

                    <DialogDescription>{multiple ? 'Select one or more files.' : 'Select a file.'}</DialogDescription>
                </DialogHeader>

                <Separator />

                {/* Toolbar */}
                <div className="flex items-center gap-2 px-4 py-3">
                    <Button type="button" onClick={() => fileInputRef.current?.click()} disabled={busy}>
                        {uploading ? (
                            <Loader2 className="mr-2 size-4 animate-spin" />
                        ) : (
                            <Upload className="mr-2 size-4" />
                        )}

                        {uploading ? 'Uploading...' : 'Upload'}
                    </Button>

                    <div className="relative ml-auto w-full max-w-sm">
                        <Search className="text-muted-foreground absolute left-3 top-1/2 size-4 -translate-y-1/2" />

                        <Input
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                            placeholder="Search media..."
                            className="pl-9"
                        />
                    </div>

                    <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*,application/pdf"
                        multiple={multiple}
                        className="hidden"
                        onChange={uploadFiles}
                    />
                </div>

                <Separator />

                {/* Body: media grid + details sidebar */}
                <div className="flex min-h-0 flex-1">
                    <ScrollArea className="min-h-0 flex-1">
                        <div className="p-4">
                            {loading ? (
                                <div className="flex min-h-75 items-center justify-center">
                                    <Loader2 className="size-6 animate-spin" />
                                </div>
                            ) : items.length === 0 ? (
                                <EmptyState />
                            ) : (
                                <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-7">
                                    {items.map((media) => (
                                        <MediaCard
                                            key={media.id}
                                            media={media}
                                            selected={selected.has(media.id)}
                                            multiple={multiple}
                                            onClick={() => toggleSelection(media)}
                                        />
                                    ))}
                                </div>
                            )}
                        </div>
                    </ScrollArea>

                    <aside className="bg-muted/30 hidden w-80 shrink-0 border-l lg:block">
                        <ScrollArea className="h-full">
                            <MediaDetails
                                media={activeMedia}
                                deleting={deleting}
                                onDelete={(media) => deleteItems([media])}
                            />
                        </ScrollArea>
                    </aside>
                </div>

                <Separator />

                {/* Footer */}
                <div className="flex items-center justify-between px-4 py-3">
                    <div className="flex items-center gap-3">
                        <div className="text-muted-foreground text-sm">
                            {selected.size > 0 ? `${selected.size} selected` : 'No media selected'}
                        </div>

                        {selected.size > 0 && (
                            <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                className="text-destructive hover:text-destructive"
                                disabled={busy}
                                onClick={() => deleteItems(selectedItems)}
                            >
                                {deleting ? (
                                    <Loader2 className="mr-2 size-4 animate-spin" />
                                ) : (
                                    <Trash2 className="mr-2 size-4" />
                                )}

                                {deleting ? 'Deleting...' : 'Delete'}
                            </Button>
                        )}
                    </div>

                    <div className="flex gap-2">
                        <Button variant="outline" type="button" onClick={() => onOpenChange(false)}>
                            Cancel
                        </Button>

                        <Button type="button" disabled={selected.size === 0 || busy} onClick={confirmSelection}>
                            Select
                        </Button>
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    );
}

function MediaCard({
    media,
    selected,
    multiple,
    onClick,
}: {
    media: Media;
    selected: boolean;
    multiple: boolean;
    onClick: () => void;
}) {
    const previewSrc = media.thumbUrl || (isImage(media) ? media.url : null);

    // A div with role="button" is used instead of <button> because the Checkbox
    // below renders its own <button>, and nesting buttons is invalid HTML.
    return (
        <div
            role="button"
            tabIndex={0}
            aria-pressed={selected}
            onClick={onClick}
            onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    onClick();
                }
            }}
            className={[
                'group bg-muted relative aspect-square cursor-pointer overflow-hidden rounded-lg border text-left transition',
                'hover:ring-ring hover:ring-2 focus-visible:ring-ring focus-visible:outline-none focus-visible:ring-2',
                selected ? 'ring-primary ring-2' : '',
            ].join(' ')}
        >
            {previewSrc ? (
                <Image
                    src={previewSrc}
                    alt={media.alt || media.fileName}
                    fill
                    sizes="(max-width: 1024px) 25vw, 160px"
                    className="object-cover"
                />
            ) : isPdf(media) ? (
                <PdfPlaceholder />
            ) : (
                <div className="flex h-full items-center justify-center">
                    <ImageIcon className="text-muted-foreground size-8" />
                </div>
            )}

            {/* Overlay */}
            <div
                className={[
                    'absolute inset-0 transition',
                    selected ? 'bg-black/30' : 'bg-black/0 group-hover:bg-black/10',
                ].join(' ')}
            />

            {/* Selection indicator */}
            <div className="pointer-events-none absolute left-2 top-2">
                {multiple ? (
                    <Checkbox checked={selected} tabIndex={-1} className="bg-background" />
                ) : (
                    <div
                        className={[
                            'bg-background flex size-5 items-center justify-center rounded-full border',
                            selected ? 'border-primary bg-primary text-primary-foreground' : '',
                        ].join(' ')}
                    >
                        {selected && <Check className="size-3.5" />}
                    </div>
                )}
            </div>

            {/* File name */}
            <div className="absolute inset-x-0 bottom-0 bg-black/60 px-2 py-1.5">
                <p className="truncate text-xs text-white">{media.fileName}</p>
            </div>
        </div>
    );
}

/** Placeholder shown in place of a thumbnail for PDF files. */
function PdfPlaceholder({ large = false }: { large?: boolean }) {
    return (
        <div className="flex h-full flex-col items-center justify-center gap-1.5 pb-6">
            <FileText className={['text-muted-foreground', large ? 'size-14' : 'size-10'].join(' ')} />

            <span className="bg-background text-muted-foreground rounded border px-1.5 py-0.5 text-[10px] font-semibold tracking-wide">
                PDF
            </span>
        </div>
    );
}

function MediaDetails({
    media,
    deleting,
    onDelete,
}: {
    media: Media | null;
    deleting: boolean;
    onDelete: (media: Media) => void;
}) {
    if (!media) {
        return <p className="text-muted-foreground p-4 text-sm">Select a file to see its details.</p>;
    }

    return (
        <div className="space-y-4 p-4">
            <div className="bg-muted relative aspect-video overflow-hidden rounded-md border">
                {isPdf(media) ? (
                    <PdfPlaceholder large />
                ) : (
                    <Image
                        src={media.url}
                        alt={media.alt || media.fileName}
                        fill
                        sizes="320px"
                        className="object-contain"
                    />
                )}
            </div>

            <div className="space-y-1 text-sm">
                <p className="break-all font-medium">{media.fileName}</p>

                <p className="text-muted-foreground">{new Date(media.createdAt).toLocaleDateString()}</p>

                <p className="text-muted-foreground">
                    {formatFileSize(media.size)}
                    {media.width && media.height ? ` · ${media.width} × ${media.height}` : ''}
                </p>

                {media.alt && <p className="text-muted-foreground">Alt text: {media.alt}</p>}
            </div>

            <Separator />

            <div className="flex flex-col gap-2">
                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    nativeButton={false}
                    render={<a href={media.url} target="_blank" rel="noreferrer" />}
                >
                    <ExternalLink className="mr-2 size-4" />
                    {isPdf(media) ? 'Open PDF' : 'View full size'}
                </Button>

                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="text-destructive hover:text-destructive"
                    disabled={deleting}
                    onClick={() => onDelete(media)}
                >
                    {deleting ? <Loader2 className="mr-2 size-4 animate-spin" /> : <Trash2 className="mr-2 size-4" />}
                    Delete permanently
                </Button>
            </div>
        </div>
    );
}

function formatFileSize(bytes: number) {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;

    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function EmptyState() {
    return (
        <div className="flex min-h-75 flex-col items-center justify-center">
            <div className="bg-muted mb-3 flex size-12 items-center justify-center rounded-full">
                <ImageIcon className="text-muted-foreground size-6" />
            </div>

            <p className="font-medium">No media found</p>

            <p className="text-muted-foreground mt-1 text-sm">Upload an image or PDF to get started.</p>
        </div>
    );
}
