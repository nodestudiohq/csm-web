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
import { categorySchema, getDescendantIds, type CategoryRow } from '@/lib/categories/schema';
import { fieldErrors } from '@/lib/zod-errors';
import { createCategory, updateCategory } from './actions';
import { slugify } from '@/lib/slug';

type Props = {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    category: CategoryRow | null; // null = create
    categories: CategoryRow[];
    onSaved: (message: string) => void;
};

export function CategoryFormDialog({ open, onOpenChange, category, categories, onSaved }: Props) {
    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-md">
                {/* Content unmounts when closed, so the form always starts fresh */}
                <CategoryForm
                    key={category?.id ?? 'new'}
                    category={category}
                    categories={categories}
                    onSaved={onSaved}
                />
            </DialogContent>
        </Dialog>
    );
}

function CategoryForm({
    category,
    categories,
    onSaved,
}: {
    category: CategoryRow | null;
    categories: CategoryRow[];
    onSaved: (message: string) => void;
}) {
    const isEdit = category !== null;

    const [name, setName] = useState(category?.name ?? '');
    const [slug, setSlug] = useState(category?.slug ?? '');
    const [slugTouched, setSlugTouched] = useState(isEdit); // in edit mode never auto-change the URL
    const [description, setDescription] = useState(category?.description ?? '');
    const [parentId, setParentId] = useState(category?.parentId ? String(category.parentId) : '');

    const [errors, setErrors] = useState<Record<string, string>>({});
    const [formError, setFormError] = useState<string | null>(null);
    const [pending, setPending] = useState(false);

    // A category can't be its own parent or sit under its own subcategory
    const blocked = category ? getDescendantIds(categories, category.id).add(category.id) : new Set<number>();
    const parentOptions = categories.filter((c) => !blocked.has(c.id));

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
            parentId: parentId ? Number(parentId) : null,
        };

        // Instant feedback; the server validates again
        const parsed = categorySchema.safeParse(payload);
        if (!parsed.success) {
            setErrors(fieldErrors(parsed.error));
            return;
        }

        setPending(true);
        try {
            const res = isEdit ? await updateCategory(category.id, parsed.data) : await createCategory(parsed.data);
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

    const slugChanged = isEdit && slug !== category.slug;

    return (
        <form onSubmit={onSubmit} noValidate className="space-y-5">
            <DialogHeader>
                <DialogTitle>{isEdit ? 'Edit category' : 'New category'}</DialogTitle>
                <DialogDescription>
                    {isEdit ? "Update this category's details." : 'Add a category to organize your posts.'}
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
                        ? "Changing the slug changes this category's URL. Old links will stop working."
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

            <Field id="cat-parent" label="Parent category" error={errors.parentId}>
                <select
                    id="cat-parent"
                    value={parentId}
                    disabled={pending}
                    onChange={(e) => setParentId(e.target.value)}
                    className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm disabled:opacity-60"
                >
                    <option value="">None (top level)</option>
                    {parentOptions.map((c) => (
                        <option key={c.id} value={c.id}>
                            {'— '.repeat(c.depth)}
                            {c.name}
                        </option>
                    ))}
                </select>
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
                    {pending ? 'Saving…' : isEdit ? 'Save changes' : 'Create category'}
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
