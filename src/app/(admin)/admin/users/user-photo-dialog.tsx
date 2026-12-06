'use client';

import { useState, type FormEvent } from 'react';
import { CircleAlert, ImagePlus, LoaderCircle } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import type { UserRow } from '@/lib/users/schema';
import { Media, MediaPickerDialog } from '@/components/media/media-picker-dialog';
import { updateUserPhoto } from './actions';

type Props = {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    user: UserRow | null;
    onSaved: (message: string) => void;
};

export function UserPhotoDialog({ open, onOpenChange, user, onSaved }: Props) {
    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-md">
                {/* Unmounts when closed, so all state (including the picker) resets on every open */}
                {user && <Body key={user.id} user={user} onSaved={onSaved} />}
            </DialogContent>
        </Dialog>
    );
}

function Body({ user, onSaved }: { user: UserRow; onSaved: (message: string) => void }) {
    const [pickerOpen, setPickerOpen] = useState(false);

    const [media, setMedia] = useState<Media | null>(null); // picked, not saved yet
    const [remove, setRemove] = useState(false); // delete the current photo
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const changed = media !== null || remove;
    const shown = media ? media.url : remove ? null : user.photo;

    function handleSelect(selection: Media | Media[]) {
        const picked = Array.isArray(selection) ? selection[0] : selection;

        if (!picked) return;

        // The picker also contains PDFs; an avatar must be an image.
        if (!picked.mimeType.startsWith('image/')) {
            setError('Please choose an image, not a PDF.');
            return;
        }

        setError(null);
        setMedia(picked);
        setRemove(false);

        // Want it to save immediately on select, without pressing "Save photo"?
        // Replace the lines above with:  void save(picked);
    }

    async function save(target: Media | null = media) {
        if (saving) return;
        if (!target && !remove) return;

        setSaving(true);
        setError(null);

        try {
            const res = target
                ? await updateUserPhoto(user.id, { mediaId: target.id })
                : await updateUserPhoto(user.id, { remove: true });

            if (res.ok) onSaved(res.message);
            else setError(res.message);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Network error. Check your connection and try again.');
        } finally {
            setSaving(false);
        }
    }

    function onSubmit(e: FormEvent<HTMLFormElement>) {
        e.preventDefault();
        void save();
    }

    return (
        <>
            <form onSubmit={onSubmit} noValidate className="space-y-5">
                <DialogHeader>
                    <DialogTitle>Profile photo</DialogTitle>
                    <DialogDescription>Update {user.name}&apos;s photo.</DialogDescription>
                </DialogHeader>

                {error && (
                    <div
                        role="alert"
                        className="flex gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-800 dark:border-red-900 dark:bg-red-950 dark:text-red-300"
                    >
                        <CircleAlert className="mt-0.5 size-4 shrink-0" />
                        <span>{error}</span>
                    </div>
                )}

                <div className="flex flex-col items-center gap-4">
                    <Avatar className="size-32">
                        <AvatarImage src={shown ?? undefined} alt="" />
                        <AvatarFallback className="text-4xl">{user.name.charAt(0).toUpperCase()}</AvatarFallback>
                    </Avatar>

                    <div className="flex flex-wrap justify-center gap-2">
                        <Button type="button" variant="outline" disabled={saving} onClick={() => setPickerOpen(true)}>
                            <ImagePlus /> {shown ? 'Choose another' : 'Choose photo'}
                        </Button>

                        {media ? (
                            // a new image is picked: go back to the current photo
                            <Button type="button" variant="ghost" disabled={saving} onClick={() => setMedia(null)}>
                                Discard
                            </Button>
                        ) : (
                            user.photo &&
                            !remove && (
                                <Button type="button" variant="ghost" disabled={saving} onClick={() => setRemove(true)}>
                                    Remove photo
                                </Button>
                            )
                        )}

                        {remove && (
                            <Button type="button" variant="ghost" disabled={saving} onClick={() => setRemove(false)}>
                                Undo remove
                            </Button>
                        )}
                    </div>

                    <p className="text-muted-foreground text-center text-xs">
                        Pick an existing image or upload a new one from the media library.
                    </p>
                </div>

                <DialogFooter>
                    <Button type="submit" disabled={!changed || saving}>
                        {saving && <LoaderCircle className="animate-spin" />}
                        {saving ? 'Saving…' : remove ? 'Remove photo' : 'Save photo'}
                    </Button>
                </DialogFooter>
            </form>

            {/* Outside the <form>, so nothing in the picker can ever submit it */}
            <MediaPickerDialog open={pickerOpen} onOpenChange={setPickerOpen} onSelect={handleSelect} />
        </>
    );
}
