'use client';

import { useState, type FormEvent } from 'react';
import { CircleAlert, LoaderCircle, Mail } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { resetPasswordSchema, type UserRow } from '@/lib/users/schema';
import { fieldErrors } from '@/lib/zod-errors';
import { resetUserPassword, sendPasswordResetLink } from './actions';
import { PasswordField } from './password-field';

type Props = {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    user: UserRow | null;
    onDone: (message: string) => void;
};

export function ResetPasswordDialog({ open, onOpenChange, user, onDone }: Props) {
    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-lg">
                {user && <Body key={user.id} user={user} onDone={onDone} />}
            </DialogContent>
        </Dialog>
    );
}

function Body({ user, onDone }: { user: UserRow; onDone: (message: string) => void }) {
    const [password, setPassword] = useState('');
    const [error, setError] = useState<string | undefined>();
    const [formError, setFormError] = useState<string | null>(null);
    // One flag for both actions, so they can never run at the same time
    const [busy, setBusy] = useState<'set' | 'send' | null>(null);

    const hasEmail = Boolean(user.email);

    // Set the password directly
    async function onSubmit(e: FormEvent<HTMLFormElement>) {
        e.preventDefault();
        if (busy) return;

        setError(undefined);
        setFormError(null);

        const check = resetPasswordSchema.safeParse({ password });
        if (!check.success) {
            setError(fieldErrors(check.error).password);
            return;
        }

        setBusy('set');
        try {
            const res = await resetUserPassword(user.id, check.data);
            if (res.ok) onDone(res.message);
            else {
                setError(res.fieldErrors?.password);
                setFormError(res.message);
            }
        } catch {
            setFormError('Network error. Check your connection and try again.');
        } finally {
            setBusy(null);
        }
    }

    // Email them a link so they choose their own password
    async function onSendLink() {
        if (busy) return;

        setError(undefined);
        setFormError(null);

        setBusy('send');
        try {
            const res = await sendPasswordResetLink(user.id);
            if (res.ok) onDone(res.message);
            else setFormError(res.message);
        } catch {
            setFormError('Network error. Check your connection and try again.');
        } finally {
            setBusy(null);
        }
    }

    return (
        <form onSubmit={onSubmit} noValidate className="space-y-5">
            <DialogHeader>
                <DialogTitle>Reset password</DialogTitle>
                <DialogDescription>
                    {hasEmail
                        ? `Set a new password for ${user.name}, or email them a link so they can choose their own.`
                        : `Set a new password for ${user.name}. They have no email address, so a reset link can't be sent.`}{' '}
                    Either way, any failed-login lock is cleared.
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

            <PasswordField
                id="reset-password"
                label="New password"
                value={password}
                onChange={(v) => {
                    setPassword(v);
                    setError(undefined);
                }}
                error={error}
                disabled={busy !== null}
            />

            <DialogFooter>
                {hasEmail && (
                    // type="button": must NOT submit the form (that would set a password)
                    <Button type="button" variant="outline" onClick={onSendLink} disabled={busy !== null}>
                        {busy === 'send' ? <LoaderCircle className="animate-spin" /> : <Mail />}
                        {busy === 'send' ? 'Sending…' : 'Send reset link'}
                    </Button>
                )}
                <Button type="submit" disabled={busy !== null}>
                    {busy === 'set' && <LoaderCircle className="animate-spin" />}
                    {busy === 'set' ? 'Saving…' : 'Set password'}
                </Button>
            </DialogFooter>
        </form>
    );
}
