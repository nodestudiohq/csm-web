'use client';

import { useState } from 'react';
import { Pencil, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { PodcastForm, type Podcast, type PodcastCategoryOption } from './podcast-form';

export function PodcastDialog({ podcast, categories }: { podcast?: Podcast; categories: PodcastCategoryOption[] }) {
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
                <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
                    <DialogHeader>
                        <DialogTitle>{isEdit ? 'Edit podcast' : 'New podcast'}</DialogTitle>
                        <DialogDescription>
                            {isEdit ? 'Update the episode details.' : 'Add an episode from a YouTube link.'}
                        </DialogDescription>
                    </DialogHeader>
                    {/* mounted only while open, so every opening starts fresh */}
                    {open && <PodcastForm podcast={podcast} categories={categories} onDone={() => setOpen(false)} />}
                </DialogContent>
            </Dialog>
        </>
    );
}
