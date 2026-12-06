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
import { Switch } from '@/components/ui/switch';
import { categoryHref, menuItemSchema, pageHref, type MenuItemRow } from './schema';
import { fieldErrors } from '@/lib/zod-errors';
import { createMenuItem, updateMenuItem } from './actions';

export type CategoryOption = { id: number; name: string; slug: string };
export type PageOption = { id: number; title: string; slug: string };

type LinkType = 'category' | 'page' | 'custom';

type Props = {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    item: MenuItemRow | null; // null = create
    defaultParentId: number | null; // pre-selected parent when adding a sub-menu
    hasChildren: boolean; // an item with sub-items must stay top-level
    topLevelItems: MenuItemRow[];
    categories: CategoryOption[];
    pages: PageOption[];
    onSaved: (message: string) => void;
};

const selectClass = 'h-9 w-full rounded-md border border-input bg-background px-2 text-sm disabled:opacity-60';

// Links are stored as plain strings. When editing, work out which picker the saved URL came from.
function inferLink(href: string, categories: CategoryOption[], pages: PageOption[]) {
    const category = categories.find((c) => categoryHref(c.slug) === href);
    if (category) return { type: 'category' as LinkType, targetId: String(category.id) };

    const page = pages.find((p) => pageHref(p.slug) === href);
    if (page) return { type: 'page' as LinkType, targetId: String(page.id) };

    return { type: 'custom' as LinkType, targetId: '' };
}

export function MenuItemFormDialog({ open, onOpenChange, item, defaultParentId, ...rest }: Props) {
    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-md">
                {/* Unmounts when closed, so the form always starts fresh */}
                <MenuItemForm
                    key={item?.id ?? `new-${defaultParentId ?? 'top'}`}
                    item={item}
                    defaultParentId={defaultParentId}
                    {...rest}
                />
            </DialogContent>
        </Dialog>
    );
}

function MenuItemForm({
    item,
    defaultParentId,
    hasChildren,
    topLevelItems,
    categories,
    pages,
    onSaved,
}: Omit<Props, 'open' | 'onOpenChange'>) {
    const isEdit = item !== null;
    const inferred = item ? inferLink(item.href, categories, pages) : { type: 'category' as LinkType, targetId: '' };

    const [linkType, setLinkType] = useState<LinkType>(inferred.type);
    const [targetId, setTargetId] = useState(inferred.targetId);
    const [customHref, setCustomHref] = useState(inferred.type === 'custom' ? (item?.href ?? '') : '');
    const [label, setLabel] = useState(item?.label ?? '');
    const [labelTouched, setLabelTouched] = useState(isEdit); // in edit mode never rename on pick
    const [parentId, setParentId] = useState(String(item ? (item.parentId ?? '') : (defaultParentId ?? '')));
    const [openInNewTab, setOpenInNewTab] = useState(item?.openInNewTab ?? false);
    const [isVisible, setIsVisible] = useState(item?.isVisible ?? true);

    const [errors, setErrors] = useState<Record<string, string>>({});
    const [formError, setFormError] = useState<string | null>(null);
    const [pending, setPending] = useState(false);

    const clear = (key: string) => setErrors((e) => ({ ...e, [key]: '' }));

    const selectedCategory = linkType === 'category' ? categories.find((c) => String(c.id) === targetId) : undefined;
    const selectedPage = linkType === 'page' ? pages.find((p) => String(p.id) === targetId) : undefined;
    const href =
        linkType === 'custom'
            ? customHref.trim()
            : selectedCategory
              ? categoryHref(selectedCategory.slug)
              : selectedPage
                ? pageHref(selectedPage.slug)
                : '';

    function onLinkTypeChange(next: LinkType) {
        setLinkType(next);
        setTargetId('');
        clear('href');
    }

    function onTargetChange(id: string) {
        setTargetId(id);
        clear('href');

        const name =
            linkType === 'category'
                ? categories.find((c) => String(c.id) === id)?.name
                : pages.find((p) => String(p.id) === id)?.title;
        if (name && !labelTouched) {
            setLabel(name);
            clear('label');
        }
    }

    async function onSubmit(e: FormEvent<HTMLFormElement>) {
        e.preventDefault();
        if (pending) return;

        setErrors({});
        setFormError(null);

        if (linkType !== 'custom' && !href) {
            setErrors({ href: linkType === 'category' ? 'Choose a category' : 'Choose a page' });
            return;
        }

        const payload = {
            label,
            href,
            parentId: parentId ? Number(parentId) : null,
            openInNewTab,
            isVisible,
        };

        // Instant feedback; the server validates again
        const parsed = menuItemSchema.safeParse(payload);
        if (!parsed.success) {
            setErrors(fieldErrors(parsed.error));
            return;
        }

        setPending(true);
        try {
            const res = isEdit ? await updateMenuItem(item.id, parsed.data) : await createMenuItem(parsed.data);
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

    return (
        <form onSubmit={onSubmit} noValidate className="space-y-5">
            <DialogHeader>
                <DialogTitle>{isEdit ? 'Edit menu item' : 'New menu item'}</DialogTitle>
                <DialogDescription>
                    Link to a category, a page, or any URL. Links are saved as plain text, so they won&apos;t change if
                    you later rename a slug.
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

            <Field id="menu-link-type" label="Link to">
                <select
                    id="menu-link-type"
                    value={linkType}
                    disabled={pending}
                    onChange={(e) => onLinkTypeChange(e.target.value as LinkType)}
                    className={selectClass}
                >
                    <option value="category">Category</option>
                    <option value="page">Page</option>
                    <option value="custom">Custom URL</option>
                </select>
            </Field>

            {linkType === 'category' && (
                <Field
                    id="menu-target"
                    label="Category"
                    error={errors.href}
                    hint={selectedCategory ? `Links to ${href}` : undefined}
                >
                    <select
                        id="menu-target"
                        value={targetId}
                        disabled={pending}
                        onChange={(e) => onTargetChange(e.target.value)}
                        className={selectClass}
                    >
                        <option value="">Choose a category…</option>
                        {categories.map((c) => (
                            <option key={c.id} value={c.id}>
                                {c.name}
                            </option>
                        ))}
                    </select>
                </Field>
            )}

            {linkType === 'page' && (
                <Field
                    id="menu-target"
                    label="Page"
                    error={errors.href}
                    hint={selectedPage ? `Links to ${href}` : 'Only published pages are listed.'}
                >
                    <select
                        id="menu-target"
                        value={targetId}
                        disabled={pending}
                        onChange={(e) => onTargetChange(e.target.value)}
                        className={selectClass}
                    >
                        <option value="">Choose a page…</option>
                        {pages.map((p) => (
                            <option key={p.id} value={p.id}>
                                {p.title}
                            </option>
                        ))}
                    </select>
                </Field>
            )}

            {linkType === 'custom' && (
                <Field
                    id="menu-href"
                    label="URL"
                    error={errors.href}
                    hint="A path like /contact, or a full https:// address."
                >
                    <Input
                        id="menu-href"
                        value={customHref}
                        disabled={pending}
                        placeholder="/contact"
                        aria-invalid={!!errors.href}
                        onChange={(e) => {
                            setCustomHref(e.target.value);
                            clear('href');
                        }}
                    />
                </Field>
            )}

            <Field id="menu-label" label="Label" error={errors.label} counter={`${label.length}/100`}>
                <Input
                    id="menu-label"
                    autoFocus
                    value={label}
                    maxLength={100}
                    disabled={pending}
                    aria-invalid={!!errors.label}
                    onChange={(e) => {
                        setLabelTouched(true);
                        setLabel(e.target.value);
                        clear('label');
                    }}
                />
            </Field>

            <Field
                id="menu-parent"
                label="Parent menu"
                error={errors.parentId}
                hint={hasChildren ? 'This item has sub-items, so it stays top-level.' : undefined}
            >
                <select
                    id="menu-parent"
                    value={parentId}
                    disabled={pending || hasChildren}
                    onChange={(e) => {
                        setParentId(e.target.value);
                        clear('parentId');
                    }}
                    className={selectClass}
                >
                    <option value="">None (top level)</option>
                    {topLevelItems
                        .filter((t) => t.id !== item?.id)
                        .map((t) => (
                            <option key={t.id} value={t.id}>
                                {t.label}
                            </option>
                        ))}
                </select>
            </Field>

            <div className="space-y-3">
                <div className="flex items-center justify-between">
                    <Label htmlFor="menu-new-tab">Open in a new tab</Label>
                    <Switch
                        id="menu-new-tab"
                        checked={openInNewTab}
                        disabled={pending}
                        onCheckedChange={setOpenInNewTab}
                    />
                </div>
                <div className="flex items-center justify-between">
                    <Label htmlFor="menu-visible">Visible on the site</Label>
                    <Switch id="menu-visible" checked={isVisible} disabled={pending} onCheckedChange={setIsVisible} />
                </div>
            </div>

            <DialogFooter>
                <Button type="submit" disabled={pending}>
                    {pending && <LoaderCircle className="animate-spin" />}
                    {pending ? 'Saving…' : isEdit ? 'Save changes' : 'Add item'}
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
