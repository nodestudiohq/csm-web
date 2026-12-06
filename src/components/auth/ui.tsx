'use client';

import Link from 'next/link';
import { useState, type ComponentProps, type ReactNode } from 'react';
import { AlertCircle, ArrowLeft, CheckCircle2, Eye, EyeOff, Loader2, Lock, type LucideIcon } from 'lucide-react';

export const cx = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(' ');

export const primaryButton =
    'flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 text-sm font-medium text-white transition hover:bg-indigo-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 disabled:cursor-not-allowed disabled:opacity-70';

export const textLink =
    'font-medium text-indigo-600 hover:text-indigo-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 dark:text-indigo-400 dark:hover:text-indigo-300';

const inputBase =
    'block h-11 w-full rounded-lg border border-neutral-300 bg-white text-sm text-neutral-900 outline-none transition placeholder:text-neutral-400 focus:border-indigo-600 focus:ring-4 focus:ring-indigo-600/15 disabled:cursor-not-allowed disabled:opacity-60 aria-invalid:border-red-500 aria-invalid:focus:ring-red-500/15 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-50 dark:placeholder:text-neutral-500 dark:focus:border-indigo-400 dark:focus:ring-indigo-400/20';

export function Spinner({ className = 'h-4 w-4' }: { className?: string }) {
    return <Loader2 className={cx('animate-spin motion-reduce:animate-none', className)} aria-hidden="true" />;
}

type FieldProps = Omit<ComponentProps<'input'>, 'className'> & {
    id: string;
    label: string;
    icon?: LucideIcon;
    error?: string;
    labelAside?: ReactNode;
    trailing?: ReactNode;
};

export function Field({ id, label, icon: Icon, error, labelAside, trailing, ...props }: FieldProps) {
    return (
        <div className="space-y-1.5">
            <div className="flex items-center justify-between">
                <label htmlFor={id} className="text-sm font-medium text-neutral-800 dark:text-neutral-200">
                    {label}
                </label>
                {labelAside}
            </div>
            <div className="relative">
                {Icon && (
                    <Icon
                        className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400"
                        aria-hidden="true"
                    />
                )}
                <input
                    id={id}
                    aria-invalid={!!error}
                    aria-describedby={error ? `${id}-error` : undefined}
                    {...props}
                    className={cx(inputBase, Icon ? 'pl-10' : 'pl-3.5', trailing ? 'pr-12' : 'pr-3.5')}
                />
                {trailing && <div className="absolute inset-y-0 right-1 flex items-center">{trailing}</div>}
            </div>
            {error && (
                <p id={`${id}-error`} className="text-xs text-red-600 dark:text-red-400">
                    {error}
                </p>
            )}
        </div>
    );
}

export function PasswordField(props: Omit<FieldProps, 'type' | 'trailing' | 'icon'>) {
    const [show, setShow] = useState(false);
    return (
        <Field
            {...props}
            icon={Lock}
            type={show ? 'text' : 'password'}
            trailing={
                <button
                    type="button"
                    onClick={() => setShow((v) => !v)}
                    disabled={props.disabled}
                    aria-label={show ? 'Hide password' : 'Show password'}
                    aria-pressed={show}
                    className="rounded-md p-2 text-neutral-500 transition hover:text-neutral-900 focus-visible:outline-2 focus-visible:outline-indigo-600 disabled:opacity-60 dark:hover:text-neutral-100"
                >
                    {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
            }
        />
    );
}

const alertStyles = {
    error: 'border-red-200 bg-red-50 text-red-800 dark:border-red-900 dark:bg-red-950 dark:text-red-300',
    success:
        'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-300',
};

export function Alert({ variant, children }: { variant: 'error' | 'success'; children: ReactNode }) {
    const Icon = variant === 'error' ? AlertCircle : CheckCircle2;
    return (
        <div
            role={variant === 'error' ? 'alert' : 'status'}
            className={cx('flex gap-2.5 rounded-lg border px-3.5 py-3 text-sm', alertStyles[variant])}
        >
            <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <div>{children}</div>
        </div>
    );
}

export function SubmitButton({
    pending,
    children,
    pendingLabel,
    disabled,
}: {
    pending: boolean;
    children: ReactNode;
    pendingLabel: string;
    disabled?: boolean;
}) {
    return (
        <button type="submit" disabled={pending || disabled} className={primaryButton}>
            {pending && <Spinner />}
            {pending ? pendingLabel : children}
        </button>
    );
}

export function BackToSignIn() {
    return (
        <Link
            href="/auth/login"
            className="mt-8 flex items-center justify-center gap-1.5 text-sm text-neutral-600 transition hover:text-neutral-900 focus-visible:outline-2 focus-visible:outline-indigo-600 dark:text-neutral-400 dark:hover:text-neutral-100"
        >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to sign in
        </Link>
    );
}

// --- password strength -------------------------------------------------------

function strengthScore(v: string) {
    let s = 0;
    if (v.length >= 8) s++;
    if (v.length >= 12) s++;
    if (/[a-z]/.test(v) && /[A-Z]/.test(v) && /\d/.test(v)) s++;
    if (/[^A-Za-z0-9]/.test(v) && v.length >= 10) s++;
    return s;
}

const strengthLabels = ['Too short', 'Weak', 'Fair', 'Good', 'Strong'];
const strengthColors = ['bg-red-500', 'bg-orange-500', 'bg-amber-500', 'bg-emerald-500'];

export function PasswordStrength({ value }: { value: string }) {
    if (!value) return null;
    const score = value.length < 8 ? 0 : Math.max(1, strengthScore(value));
    return (
        <div className="space-y-1.5" aria-live="polite">
            <div className="flex gap-1.5">
                {[0, 1, 2, 3].map((i) => (
                    <span
                        key={i}
                        className={cx(
                            'h-1 flex-1 rounded-full bg-neutral-200 transition-colors dark:bg-neutral-800',
                            i < score && strengthColors[score - 1]
                        )}
                    />
                ))}
            </div>
            <p className="text-xs text-neutral-500 dark:text-neutral-400">Strength: {strengthLabels[score]}</p>
        </div>
    );
}
