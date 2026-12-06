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
import {
    ROLES,
    ROLE_HINT,
    ROLE_LABEL,
    createUserSchema,
    userSchema,
    type UserRole,
    type UserRow,
} from '@/lib/users/schema';
import { createUser, updateUser } from './actions';
import { PasswordField } from './password-field';

type Props = {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    user: UserRow | null; // null = create
    currentUserId: number;
    onSaved: (message: string) => void;
};

export function UserFormDialog({ open, onOpenChange, user, currentUserId, onSaved }: Props) {
    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
                {/* Unmounts when closed, so the form always starts fresh */}
                <UserForm key={user?.id ?? 'new'} user={user} currentUserId={currentUserId} onSaved={onSaved} />
            </DialogContent>
        </Dialog>
    );
}

function UserForm({
    user,
    currentUserId,
    onSaved,
}: {
    user: UserRow | null;
    currentUserId: number;
    onSaved: (message: string) => void;
}) {
    const isEdit = user !== null;
    const isSelf = user?.id === currentUserId;

    const [name, setName] = useState(user?.name ?? '');
    const [email, setEmail] = useState(user?.email ?? '');
    const [role, setRole] = useState<UserRole>(user?.role ?? 'AUTHOR');
    const [bio, setBio] = useState(user?.bio ?? '');
    const [password, setPassword] = useState('');

    const [errors, setErrors] = useState<Record<string, string>>({});
    const [formError, setFormError] = useState<string | null>(null);
    const [pending, setPending] = useState(false);

    // Password input stays locked until an email has been entered
    const hasEmail = email.trim().length > 0;

    const clear = (key: string) => setErrors((e) => ({ ...e, [key]: '' }));

    async function onSubmit(e: FormEvent<HTMLFormElement>) {
        e.preventDefault();
        if (pending) return;

        setErrors({});
        setFormError(null);

        const base = { name, email, role, bio };
        const check = isEdit ? userSchema.safeParse(base) : createUserSchema.safeParse({ ...base, password });
        if (!check.success) {
            setErrors(fieldErrors(check.error));
            return;
        }

        setPending(true);
        try {
            const res = isEdit ? await updateUser(user.id, check.data) : await createUser(check.data);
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
                <DialogTitle>{isEdit ? 'Edit user' : 'New user'}</DialogTitle>
                <DialogDescription>
                    {isEdit
                        ? "Update this person's details and role."
                        : 'Create an account. They sign in with this email and password.'}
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

            <Field id="user-name" label="Name" error={errors.name}>
                <Input
                    id="user-name"
                    autoFocus
                    value={name}
                    disabled={pending}
                    aria-invalid={!!errors.name}
                    onChange={(e) => {
                        setName(e.target.value);
                        clear('name');
                    }}
                />
            </Field>

            <Field id="user-email" label="Email" error={errors.email}>
                <Input
                    id="user-email"
                    type="email"
                    autoComplete="off"
                    value={email}
                    disabled={pending}
                    aria-invalid={!!errors.email}
                    onChange={(e) => {
                        const v = e.target.value;
                        setEmail(v);
                        clear('email');
                        // Emptying the email also discards any password typed earlier
                        if (!v.trim()) {
                            setPassword('');
                            clear('password');
                        }
                    }}
                />
            </Field>

            <Field
                id="user-role"
                label="Role"
                error={errors.role}
                hint={isSelf ? "You can't change your own role." : ROLE_HINT[role]}
            >
                <select
                    id="user-role"
                    value={role}
                    disabled={pending || isSelf}
                    onChange={(e) => {
                        setRole(e.target.value as UserRole);
                        clear('role');
                    }}
                    className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm disabled:opacity-60"
                >
                    {ROLES.map((r) => (
                        <option key={r} value={r}>
                            {ROLE_LABEL[r]}
                        </option>
                    ))}
                </select>
            </Field>

            {!isEdit && (
                <>
                    <PasswordField
                        id="user-password"
                        value={password}
                        onChange={(v) => {
                            setPassword(v);
                            clear('password');
                        }}
                        error={errors.password}
                        disabled={pending || !hasEmail}
                    />
                    {!hasEmail && (
                        <p className="-mt-3 text-xs text-muted-foreground">Enter an email first to set a password.</p>
                    )}
                </>
            )}

            <Field id="user-bio" label="Bio (optional)" error={errors.bio} counter={`${bio.length}/1000`}>
                <Textarea
                    id="user-bio"
                    rows={3}
                    value={bio}
                    disabled={pending}
                    aria-invalid={!!errors.bio}
                    onChange={(e) => {
                        setBio(e.target.value);
                        clear('bio');
                    }}
                />
            </Field>

            <DialogFooter>
                <Button type="submit" disabled={pending}>
                    {pending && <LoaderCircle className="animate-spin" />}
                    {pending ? 'Saving…' : isEdit ? 'Save changes' : 'Create user'}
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
