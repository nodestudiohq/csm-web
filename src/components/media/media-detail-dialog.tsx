'use client';

import { useEffect, useRef, useState } from 'react';
import { Check, CircleAlert, Copy, ExternalLink, FileText, LoaderCircle, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { formatBytes, isImage, type MediaItem } from '@/lib/media/constants';

// Fixed locale + zone so server and browser render the same text
const dateFormat = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'UTC' });

type Props = {
    item: MediaItem | null;
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onChanged: (message: string) => void;
};

type Msg = { ok: boolean; message: string } | null;

// ---------------------------------------------------------------------------
// API helpers (module scope: not re-created on every render)
// ---------------------------------------------------------------------------

async function readMessage(res: Response, fallback: string): Promise<string> {
    try {
        const data = await res.json();
        if (typeof data?.message === 'string' && data.message) return data.message;
    } catch {
        // Non-JSON body (e.g. proxy error page); fall through.
    }
    return fallback;
}

async function updateMediaAlt(id: number, alt: string): Promise<{ ok: boolean; message: string }> {
    const res = await fetch(`/api/media/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ alt: alt.trim() }),
    });

    if (res.ok) return { ok: true, message: 'Alt text saved.' };
    return { ok: false, message: await readMessage(res, 'Unable to save alt text.') };
}

// ---------------------------------------------------------------------------

export function MediaDetailDialog({ item, open, onOpenChange, onChanged }: Props) {
    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-3xl">
                {/* Unmounts when closed, so every open starts with fresh state */}
                {item && <Body key={item.id} item={item} onChanged={onChanged} />}
            </DialogContent>
        </Dialog>
    );
}

function Body({ item, onChanged }: { item: MediaItem; onChanged: (message: string) => void }) {
    const urlRef = useRef<HTMLInputElement>(null);
    const copyTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
    const [copied, setCopied] = useState(false);

    const [alt, setAlt] = useState(item.alt ?? '');
    const [savedAlt, setSavedAlt] = useState(item.alt ?? '');
    const [saving, setSaving] = useState(false);
    const [altMsg, setAltMsg] = useState<Msg>(null);

    const [confirming, setConfirming] = useState(false);
    const [deleting, setDeleting] = useState(false);
    const [deleteError, setDeleteError] = useState<string | null>(null);

    const image = isImage(item.mimeType);
    const altDirty = alt.trim() !== savedAlt;

    // Clear the "copied" timer if the dialog closes mid-countdown
    useEffect(() => () => clearTimeout(copyTimer.current), []);

    async function copy() {
        try {
            await navigator.clipboard.writeText(item.url);
            setCopied(true);
            clearTimeout(copyTimer.current);
            copyTimer.current = setTimeout(() => setCopied(false), 2000);
        } catch {
            urlRef.current?.select(); // clipboard blocked: select it so Ctrl+C works
        }
    }

    async function saveAlt() {
        if (saving || !altDirty) return;
        setSaving(true);
        setAltMsg(null);
        try {
            const res = await updateMediaAlt(item.id, alt);
            if (res.ok) {
                const trimmed = alt.trim();
                setAlt(trimmed); // keep the input in sync so "dirty" resets correctly
                setSavedAlt(trimmed);
            }
            setAltMsg(res);
        } catch {
            setAltMsg({ ok: false, message: 'Network error. Please try again.' });
        } finally {
            setSaving(false);
        }
    }

    async function remove() {
        if (deleting) return;
        setDeleting(true);
        setDeleteError(null);
        try {
            const res = await fetch(`/api/media/${item.id}`, { method: 'DELETE' });

            // 404 means it's already gone (e.g. deleted in another tab), so treat it as success.
            if (res.ok || res.status === 404) {
                onChanged('Media deleted');
                return;
            }

            setDeleteError(await readMessage(res, 'Unable to delete media. Please try again.'));
        } catch {
            setDeleteError('Network error. Please try again.');
        } finally {
            setDeleting(false);
        }
    }

    return (
        <>
            <DialogHeader>
                <DialogTitle className="truncate pr-8">{item.fileName}</DialogTitle>
                <DialogDescription>Uploaded on {dateFormat.format(new Date(item.createdAt))} UTC</DialogDescription>
            </DialogHeader>

            <div className="grid gap-6 md:grid-cols-2">
                {/* Preview */}
                <div className="flex min-h-48 items-center justify-center overflow-hidden rounded-lg border bg-muted">
                    {image ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                            src={item.url}
                            alt={savedAlt || item.fileName}
                            className="max-h-80 w-full object-contain"
                        />
                    ) : (
                        <div className="flex flex-col items-center gap-2 p-8 text-muted-foreground">
                            <FileText className="size-12" />
                            <span className="text-sm">PDF document</span>
                        </div>
                    )}
                </div>

                {/* Details */}
                <div className="space-y-5">
                    <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm">
                        <dt className="text-muted-foreground">Type</dt>
                        <dd>{item.mimeType}</dd>
                        <dt className="text-muted-foreground">Size</dt>
                        <dd>{formatBytes(item.size)}</dd>
                        {item.width && item.height && (
                            <>
                                <dt className="text-muted-foreground">Dimensions</dt>
                                <dd>
                                    {item.width} × {item.height}px
                                </dd>
                            </>
                        )}
                    </dl>

                    <div className="space-y-2">
                        <Label htmlFor="media-url">File URL</Label>
                        <div className="flex gap-2">
                            <Input
                                id="media-url"
                                ref={urlRef}
                                readOnly
                                value={item.url}
                                onFocus={(e) => e.currentTarget.select()}
                            />
                            <Button type="button" variant="outline" onClick={copy} aria-label="Copy URL">
                                {copied ? <Check /> : <Copy />}
                            </Button>
                        </div>
                    </div>

                    {/* {image && item.variants.length > 0 && <Sizes item={item} />} */}

                    {image && (
                        <div className="space-y-2">
                            <Label htmlFor="media-alt">Alt text</Label>
                            <Input
                                id="media-alt"
                                value={alt}
                                disabled={saving}
                                maxLength={500}
                                placeholder="Describe the image for screen readers and SEO"
                                onChange={(e) => {
                                    setAlt(e.target.value);
                                    setAltMsg(null);
                                }}
                                onKeyDown={(e) => e.key === 'Enter' && saveAlt()}
                            />
                            <div className="flex items-center gap-3">
                                <Button type="button" size="sm" onClick={saveAlt} disabled={!altDirty || saving}>
                                    {saving && <LoaderCircle className="animate-spin" />}
                                    {saving ? 'Saving…' : 'Save alt text'}
                                </Button>
                                <span
                                    aria-live="polite"
                                    className={`text-xs ${altMsg?.ok ? 'text-green-600 dark:text-green-400' : 'text-destructive'}`}
                                >
                                    {altMsg?.message}
                                </span>
                            </div>
                        </div>
                    )}

                    <div className="flex flex-wrap items-center gap-2 border-t pt-4">
                        <Button
                            variant="outline"
                            size="sm"
                            nativeButton={false}
                            render={<a href={item.url} target="_blank" rel="noopener noreferrer" />}
                        >
                            Open <ExternalLink />
                        </Button>

                        {!confirming ? (
                            <Button
                                variant="outline"
                                size="sm"
                                className="ml-auto text-destructive"
                                onClick={() => setConfirming(true)}
                            >
                                <Trash2 /> Delete
                            </Button>
                        ) : (
                            <div className="ml-auto flex items-center gap-2">
                                <span className="text-sm">Delete permanently?</span>
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => {
                                        setConfirming(false);
                                        setDeleteError(null);
                                    }}
                                    disabled={deleting}
                                >
                                    Cancel
                                </Button>
                                <Button variant="destructive" size="sm" onClick={remove} disabled={deleting}>
                                    {deleting && <LoaderCircle className="animate-spin" />}
                                    {deleting ? 'Deleting…' : 'Yes, delete'}
                                </Button>
                            </div>
                        )}
                    </div>

                    {deleteError && (
                        <p role="alert" className="flex items-start gap-1.5 text-sm text-destructive">
                            <CircleAlert className="mt-0.5 size-4 shrink-0" /> {deleteError}
                        </p>
                    )}
                </div>
            </div>
        </>
    );
}
