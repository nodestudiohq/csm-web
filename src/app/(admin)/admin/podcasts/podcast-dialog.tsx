'use client';

import { useState } from 'react';
import { Pencil, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { PodcastForm } from './podcast-form';
import { Podcast } from '@/types/podcast.type';

export function PodcastDialog({ podcast }: { podcast?: Podcast }) {
    const [open, setOpen] = useState(false);
    const isEdit = Boolean(podcast);

    return (
        <>
            {isEdit ? (
                <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label={`Edit ${podcast!.title}`}
                    title="Edit"
                    className="text-muted-foreground hover:text-foreground"
                    onClick={() => setOpen(true)}
                >
                    <Pencil className="size-4" />
                </Button>
            ) : (
                <Button type="button" onClick={() => setOpen(true)}>
                    <Plus className="size-4" />
                    New podcast
                </Button>
            )}

            <Dialog open={open} onOpenChange={setOpen}>
                <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
                    <DialogHeader>
                        <DialogTitle>{isEdit ? 'Edit podcast' : 'New podcast'}</DialogTitle>
                        <DialogDescription>
                            {isEdit ? 'Update the title, slug, video or date.' : 'Add a podcast from a YouTube link.'}
                        </DialogDescription>
                    </DialogHeader>
                    <PodcastForm podcast={podcast} onDone={() => setOpen(false)} />
                </DialogContent>
            </Dialog>
        </>
    );
}
