'use client';

import { useState, useTransition } from 'react';
import { ChevronDown, ChevronUp, CornerDownRight, Eye, EyeOff, ExternalLink, Pencil, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import type { ActionResult, MenuItemRow } from './schema';

import { deleteMenuItem, moveMenuItem, setMenuItemVisibility } from './actions';
import { MenuItemFormDialog, type CategoryOption, type PageOption } from './menu-item-form-dialog';

type DialogState = { open: boolean; item: MenuItemRow | null; parentId: number | null };

export function MenuManager({
    items,
    categories,
    pages,
}: {
    items: MenuItemRow[];
    categories: CategoryOption[];
    pages: PageOption[];
}) {
    const [dialog, setDialog] = useState<DialogState>({ open: false, item: null, parentId: null });
    const [toDelete, setToDelete] = useState<MenuItemRow | null>(null);
    const [pending, startTransition] = useTransition();

    const topLevel = items.filter((i) => i.parentId === null);
    const childrenOf = (id: number) => items.filter((i) => i.parentId === id);

    function run(action: () => Promise<ActionResult>) {
        startTransition(async () => {
            const res = await action();
            if (!res.ok) toast.error(res.message);
            else if (res.message) toast.success(res.message);
        });
    }

    function openCreate(parentId: number | null = null) {
        setDialog({ open: true, item: null, parentId });
    }

    function openEdit(item: MenuItemRow) {
        setDialog({ open: true, item, parentId: item.parentId });
    }

    function handleSaved(message: string) {
        toast.success(message);
        setDialog((d) => ({ ...d, open: false }));
    }

    function renderRow(item: MenuItemRow, index: number, siblings: MenuItemRow[], depth: 0 | 1) {
        return (
            <li key={item.id}>
                <div className={`flex items-center gap-3 px-3 py-2.5 ${depth === 1 ? 'bg-muted/30 pl-10' : ''}`}>
                    {depth === 1 && <CornerDownRight className="size-4 shrink-0 text-muted-foreground" />}

                    <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                            <span className={`truncate font-medium ${item.isVisible ? '' : 'text-muted-foreground'}`}>
                                {item.label}
                            </span>
                            {!item.isVisible && <Badge variant="secondary">Hidden</Badge>}
                            {item.openInNewTab && <ExternalLink className="size-3.5 text-muted-foreground" />}
                        </div>
                        <p className="truncate text-xs text-muted-foreground">{item.href}</p>
                    </div>

                    <div className="flex shrink-0 items-center">
                        <IconButton
                            label="Move up"
                            disabled={pending || index === 0}
                            onClick={() => run(() => moveMenuItem(item.id, 'up'))}
                        >
                            <ChevronUp className="size-4" />
                        </IconButton>
                        <IconButton
                            label="Move down"
                            disabled={pending || index === siblings.length - 1}
                            onClick={() => run(() => moveMenuItem(item.id, 'down'))}
                        >
                            <ChevronDown className="size-4" />
                        </IconButton>
                        {depth === 0 && (
                            <IconButton label="Add sub-menu item" onClick={() => openCreate(item.id)}>
                                <Plus className="size-4" />
                            </IconButton>
                        )}
                        <IconButton
                            label={item.isVisible ? 'Hide' : 'Show'}
                            disabled={pending}
                            onClick={() => run(() => setMenuItemVisibility(item.id, !item.isVisible))}
                        >
                            {item.isVisible ? <Eye className="size-4" /> : <EyeOff className="size-4" />}
                        </IconButton>
                        <IconButton label="Edit" onClick={() => openEdit(item)}>
                            <Pencil className="size-4" />
                        </IconButton>
                        <IconButton label="Delete" onClick={() => setToDelete(item)}>
                            <Trash2 className="size-4 text-destructive" />
                        </IconButton>
                    </div>
                </div>

                {depth === 0 && childrenOf(item.id).length > 0 && (
                    <ul className="divide-y border-t">
                        {childrenOf(item.id).map((child, i, arr) => renderRow(child, i, arr, 1))}
                    </ul>
                )}
            </li>
        );
    }

    const deleteChildCount = toDelete ? childrenOf(toDelete.id).length : 0;

    return (
        <div className="space-y-4">
            <div className="flex justify-end">
                <Button type="button" onClick={() => openCreate(null)}>
                    <Plus className="size-4" />
                    Add menu item
                </Button>
            </div>

            {topLevel.length === 0 ? (
                <div className="rounded-md border border-dashed p-10 text-center text-sm text-muted-foreground">
                    No menu items yet. Add your first one to build the navigation.
                </div>
            ) : (
                <ul className="divide-y overflow-hidden rounded-md border">
                    {topLevel.map((item, i, arr) => renderRow(item, i, arr, 0))}
                </ul>
            )}

            <MenuItemFormDialog
                open={dialog.open}
                onOpenChange={(open) => setDialog((d) => ({ ...d, open }))}
                item={dialog.item}
                defaultParentId={dialog.parentId}
                hasChildren={dialog.item ? childrenOf(dialog.item.id).length > 0 : false}
                topLevelItems={topLevel}
                categories={categories}
                pages={pages}
                onSaved={handleSaved}
            />

            <Dialog open={toDelete !== null} onOpenChange={(open) => !open && setToDelete(null)}>
                <DialogContent className="sm:max-w-sm">
                    <DialogHeader>
                        <DialogTitle>Delete “{toDelete?.label}”?</DialogTitle>
                        <DialogDescription>
                            {deleteChildCount > 0
                                ? `This also deletes its ${deleteChildCount} sub-item${deleteChildCount === 1 ? '' : 's'}. `
                                : ''}
                            This can&apos;t be undone.
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={() => setToDelete(null)}>
                            Cancel
                        </Button>
                        <Button
                            type="button"
                            variant="destructive"
                            disabled={pending}
                            onClick={() => {
                                const target = toDelete;
                                setToDelete(null);
                                if (target) run(() => deleteMenuItem(target.id));
                            }}
                        >
                            Delete
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}

function IconButton({
    label,
    disabled,
    onClick,
    children,
}: {
    label: string;
    disabled?: boolean;
    onClick: () => void;
    children: React.ReactNode;
}) {
    return (
        <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-8"
            aria-label={label}
            title={label}
            disabled={disabled}
            onClick={onClick}
        >
            {children}
        </Button>
    );
}
