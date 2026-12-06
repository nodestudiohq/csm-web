'use client';

import { useState } from 'react';
import { CircleAlert, LoaderCircle } from 'lucide-react';
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Label } from '@/components/ui/label';
import type { UserOption, UserRow } from '@/lib/users/schema';
import { deleteUser } from './actions';

type Props = {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    user: UserRow | null;
    options: UserOption[];
    onDeleted: (message: string) => void;
};

export function DeleteUserDialog({ open, onOpenChange, user, options, onDeleted }: Props) {
    return (
        <AlertDialog open={open} onOpenChange={onOpenChange}>
            <AlertDialogContent>
                {/* Unmounts when closed, so state resets on every open */}
                {user && <Body key={user.id} user={user} options={options} onDeleted={onDeleted} />}
            </AlertDialogContent>
        </AlertDialog>
    );
}

function Body({
    user,
    options,
    onDeleted,
}: {
    user: UserRow;
    options: UserOption[];
    onDeleted: (message: string) => void;
}) {
    const [heirId, setHeirId] = useState('');
    const [pending, setPending] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const hasPosts = user.postCount > 0;
    const heirs = options.filter((o) => o.id !== user.id);
    const canDelete = !hasPosts || heirId !== '';

    async function confirm() {
        if (pending || !canDelete) return;
        setPending(true);
        setError(null);

        try {
            const res = await deleteUser(user.id, hasPosts ? Number(heirId) : null);
            if (res.ok) onDeleted(res.message);
            else setError(res.message);
        } catch {
            setError('Network error. Check your connection and try again.');
        } finally {
            setPending(false);
        }
    }

    return (
        <>
            <AlertDialogHeader>
                <AlertDialogTitle>Delete {user.name}?</AlertDialogTitle>
                <AlertDialogDescription>
                    This can't be undone. Files they uploaded stay in the media library.
                    {!hasPosts && ' If you only want to stop them signing in, block them instead.'}
                </AlertDialogDescription>
            </AlertDialogHeader>

            {hasPosts && (
                <div className="space-y-2">
                    <Label htmlFor="heir">
                        Move their {user.postCount} post{user.postCount === 1 ? '' : 's'} to
                    </Label>
                    <select
                        id="heir"
                        value={heirId}
                        disabled={pending}
                        onChange={(e) => setHeirId(e.target.value)}
                        className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm disabled:opacity-60"
                    >
                        <option value="">Choose a user…</option>
                        {heirs.map((o) => (
                            <option key={o.id} value={o.id}>
                                {o.name} ({o.email})
                            </option>
                        ))}
                    </select>
                </div>
            )}

            {error && (
                <div
                    role="alert"
                    className="flex gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-800 dark:border-red-900 dark:bg-red-950 dark:text-red-300"
                >
                    <CircleAlert className="mt-0.5 size-4 shrink-0" />
                    <span>{error}</span>
                </div>
            )}

            <AlertDialogFooter>
                <AlertDialogCancel disabled={pending}>Cancel</AlertDialogCancel>
                {/* Base UI: the Action button doesn't close the dialog, we do it on success */}
                <AlertDialogAction variant="destructive" onClick={confirm} disabled={pending || !canDelete}>
                    {pending && <LoaderCircle className="animate-spin" />}
                    {pending ? 'Deleting…' : 'Delete user'}
                </AlertDialogAction>
            </AlertDialogFooter>
        </>
    );
}
