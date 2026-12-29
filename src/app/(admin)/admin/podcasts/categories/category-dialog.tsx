'use client';

import { useActionState, useEffect, useState, useTransition } from 'react';
import { Loader2, Pencil, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { createPodcastCategory, deletePodcastCategory, updatePodcastCategory, type CategoryFormState } from './actions';

type Category = { id: number; name: string; slug: string; description: string | null };

function Form({ category, onDone }: { category?: Category; onDone: () => void }) {
    const action = category ? updatePodcastCategory.bind(null, category.id) : createPodcastCategory;
    const [state, formAction, pending] = useActionState<CategoryFormState, FormData>(action, {});
    const fe = state.fieldErrors ?? {};

    useEffect(() => {
        if (state.ok) onDone();
    }, [state, onDone]);

    return (
        <form action={formAction} className="space-y-4">
            {state.error && (
                <p role="alert" className="rounded-md border p-3 text-sm text-destructive">
                    {state.error}
                </p>
            )}

            <div className="space-y-1.5">
                <label htmlFor="pc-name" className="text-sm font-medium">
                    Name
                </label>
                <Input id="pc-name" name="name" defaultValue={category?.name} required maxLength={100} />
                {fe.name?.map((e) => (
                    <p key={e} className="text-xs text-destructive">
                        {e}
                    </p>
                ))}
            </div>

            <div className="space-y-1.5">
                <label htmlFor="pc-slug" className="text-sm font-medium">
                    Slug
                </label>
                <Input id="pc-slug" name="slug" defaultValue={category?.slug} maxLength={100} />
                <p className="text-xs text-muted-foreground">Empty = generated from the name.</p>
                {fe.slug?.map((e) => (
                    <p key={e} className="text-xs text-destructive">
                        {e}
                    </p>
                ))}
            </div>

            <div className="space-y-1.5">
                <label htmlFor="pc-desc" className="text-sm font-medium">
                    Description (optional)
                </label>
                <Input id="pc-desc" name="description" defaultValue={category?.description ?? ''} maxLength={255} />
            </div>

            <div className="flex justify-end gap-3">
                <Button type="button" variant="outline" onClick={onDone} disabled={pending}>
                    Cancel
                </Button>
                <Button type="submit" disabled={pending}>
                    {pending ? 'Saving…' : category ? 'Save changes' : 'Create'}
                </Button>
            </div>
        </form>
    );
}

export function CategoryDialog({ category }: { category?: Category }) {
    const [open, setOpen] = useState(false);
    const isEdit = Boolean(category);

    return (
        <>
            {isEdit ? (
                <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label={`Edit ${category!.name}`}
                    title="Edit"
                    onClick={() => setOpen(true)}
                >
                    <Pencil className="size-4" />
                </Button>
            ) : (
                <Button type="button" onClick={() => setOpen(true)}>
                    <Plus className="size-4" />
                    New category
                </Button>
            )}
            <Dialog open={open} onOpenChange={setOpen}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>{isEdit ? 'Edit category' : 'New category'}</DialogTitle>
                        <DialogDescription>Podcast categories group episodes on the website.</DialogDescription>
                    </DialogHeader>
                    {open && <Form category={category} onDone={() => setOpen(false)} />}
                </DialogContent>
            </Dialog>
        </>
    );
}

export function DeleteCategoryButton({ id, name }: { id: number; name: string }) {
    const [pending, startTransition] = useTransition();

    return (
        <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={`Delete ${name}`}
            title="Delete"
            disabled={pending}
            className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
            onClick={() => {
                if (!window.confirm(`Delete the category "${name}"?`)) return;
                startTransition(async () => {
                    const r = await deletePodcastCategory(id);
                    if (r.ok) toast.success(r.message);
                    else toast.error(r.message);
                });
            }}
        >
            {pending ? <Loader2 className="size-4 animate-spin" /> : <Trash2 className="size-4" />}
        </Button>
    );
}
