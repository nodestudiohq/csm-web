'use client';

import { useState, type FormEvent, type ReactNode } from 'react';
import { CircleAlert, LoaderCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { fieldErrors } from '@/lib/zod-errors';
import { slugify } from '@/lib/slug';
import { TagRow, tagSchema } from '@/app/(admin)/admin/tags/schema';
import { createTag, updateTag } from './actions';

type Props = {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    tag: TagRow | null; // null = create
    tags: TagRow[];
    onSaved: (message: string) => void;
};

export function TagFormDialog({ open, onOpenChange, tag, tags, onSaved }: Props) {
    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-md">
                {/* Content unmounts when closed, so the form always starts fresh */}
                <TagForm key={tag?.id ?? 'new'} tag={tag} tags={tags} onSaved={onSaved} />
            </DialogContent>
        </Dialog>
    );
}

function TagForm({ tag, tags, onSaved }: { tag: TagRow | null; tags: TagRow[]; onSaved: (message: string) => void }) {
    const isEdit = tag !== null;

    const [name, setName] = useState(tag?.name ?? '');
    const [slug, setSlug] = useState(tag?.slug ?? '');
    const [slugTouched, setSlugTouched] = useState(isEdit); // in edit mode never auto-change the URL
    const [description, setDescription] = useState(tag?.description ?? '');
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [formError, setFormError] = useState<string | null>(null);
    const [pending, setPending] = useState(false);

    // A category can't be its own parent or sit under its own subcategory
    function onNameChange(value: string) {
        setName(value);
        if (!slugTouched) setSlug(slugify(value));
        setErrors((e) => ({ ...e, name: '' }));
    }

    async function onSubmit(e: FormEvent<HTMLFormElement>) {
        e.preventDefault();
        if (pending) return;

        setErrors({});
        setFormError(null);

        const payload = {
            name,
            slug,
            description,
        };

        // Instant feedback; the server validates again
        const parsed = tagSchema.safeParse(payload);
        if (!parsed.success) {
            setErrors(fieldErrors(parsed.error));
            return;
        }

        setPending(true);
        try {
            const res = isEdit ? await updateTag(tag.id, parsed.data) : await createTag(parsed.data);
            if (res.ok) {
                onSaved(res.message);
            } else {
                setErrors(res.fieldErrors ?? {});
                setFormError(res.message);
            }
        } catch {
            setFormError('Network error. Check your connection and try again.');
        } finally {
            setPending(false);
        }
    }

    const slugChanged = isEdit && slug !== tag.slug;

    return (
        <form onSubmit={onSubmit} noValidate className="space-y-5">
            <DialogHeader>
                <DialogTitle>{isEdit ? 'Edit tag' : 'New tag'}</DialogTitle>
                <DialogDescription>
                    {isEdit ? "Update this tag's details." : 'Add a tag to organize your posts.'}
                </DialogDescription>
            </DialogHeader>

            {formError && (
                <div
                    role="alert"
                    className="flex gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-800 dark:border-red-900 dark:bg-red-950 dark:text-red-300"
                >
                    <CircleAlert className="mt-0.5 size-4 shrink-0" />
                    <span>{formError}</span>
                </div>
            )}

            <Field id="cat-name" label="Name" error={errors.name}>
                <Input
                    id="cat-name"
                    autoFocus
                    value={name}
                    disabled={pending}
                    aria-invalid={!!errors.name}
                    onChange={(e) => onNameChange(e.target.value)}
                />
            </Field>

            <Field
                id="cat-slug"
                label="Slug"
                error={errors.slug}
                hint={
                    slugChanged
                        ? "Changing the slug changes this tag's URL. Old links will stop working."
                        : 'Used in the URL. Lowercase letters, numbers and hyphens.'
                }
            >
                <Input
                    id="cat-slug"
                    value={slug}
                    disabled={pending}
                    aria-invalid={!!errors.slug}
                    onChange={(e) => {
                        setSlugTouched(true);
                        setSlug(e.target.value);
                        setErrors((er) => ({ ...er, slug: '' }));
                    }}
                />
            </Field>

            <Field
                id="cat-description"
                label="Description"
                error={errors.description}
                counter={`${description.length}/255`}
            >
                <Textarea
                    id="cat-description"
                    rows={3}
                    value={description}
                    disabled={pending}
                    aria-invalid={!!errors.description}
                    onChange={(e) => setDescription(e.target.value)}
                />
            </Field>

            <DialogFooter>
                <Button type="submit" disabled={pending}>
                    {pending && <LoaderCircle className="animate-spin" />}
                    {pending ? 'Saving…' : isEdit ? 'Save changes' : 'Create tag'}
                </Button>
            </DialogFooter>
        </form>
    );
}

function Field({
    id,
    label,
    hint,
    error,
    counter,
    children,
}: {
    id: string;
    label: string;
    hint?: string;
    error?: string;
    counter?: string;
    children: ReactNode;
}) {
    return (
        <div className="space-y-2">
            <div className="flex items-center justify-between">
                <Label htmlFor={id}>{label}</Label>
                {counter && <span className="text-xs tabular-nums text-muted-foreground">{counter}</span>}
            </div>
            {children}
            {hint && !error && <p className="text-xs text-muted-foreground">{hint}</p>}
            {error && <p className="text-xs text-destructive">{error}</p>}
        </div>
    );
}
