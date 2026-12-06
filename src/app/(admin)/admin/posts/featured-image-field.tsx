'use client';

import { useState } from 'react';
import { ImagePlus } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Media, MediaPickerDialog } from '@/components/media/media-picker-dialog';

export function FeaturedImageField({
    media,
    onChange,
}: {
    media: Media | null;
    onChange: (media: Media | null) => void;
}) {
    const [pickerOpen, setPickerOpen] = useState(false);
    const [error, setError] = useState<string | null>(null);

    function handleSelect(selection: Media | Media[]) {
        const picked = Array.isArray(selection) ? selection[0] : selection;

        if (!picked) return;

        // The picker also contains PDFs; a featured image must be an image.
        if (!picked.mimeType.startsWith('image/')) {
            setError('Please choose an image, not a PDF.');
            return;
        }

        setError(null);
        onChange(picked);
        setPickerOpen(false);
    }

    return (
        <div className="space-y-3">
            {media ? (
                <>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                        src={media.url}
                        alt={media.alt ?? ''}
                        className="aspect-video w-full rounded-md border object-cover"
                    />
                    <p className="truncate text-xs text-muted-foreground">{media.fileName}</p>
                    {!media.alt && <p className="text-xs text-amber-600">No alt text. Add one in the media library.</p>}
                    <div className="flex gap-2">
                        <Button type="button" variant="outline" size="sm" onClick={() => setPickerOpen(true)}>
                            Change
                        </Button>
                        <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                                setError(null);
                                onChange(null);
                            }}
                        >
                            Remove
                        </Button>
                    </div>
                </>
            ) : (
                <button
                    type="button"
                    onClick={() => setPickerOpen(true)}
                    className="flex aspect-video w-full flex-col items-center justify-center gap-2 rounded-md border border-dashed text-sm text-muted-foreground hover:bg-muted/40"
                >
                    <ImagePlus className="size-5" />
                    Choose featured image
                </button>
            )}

            {error && <p className="text-xs text-destructive">{error}</p>}

            <MediaPickerDialog open={pickerOpen} onOpenChange={setPickerOpen} onSelect={handleSelect} />
        </div>
    );
}
