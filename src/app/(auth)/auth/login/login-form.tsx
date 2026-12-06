'use client';

import Link from 'next/link';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { signIn } from 'next-auth/react';
import { CheckCircle2, Mail } from 'lucide-react';
import { loginSchema } from '@/lib/auth/schema';
import { getAuthErrorMessage } from '@/lib/auth/messages';
import { Alert, Field, PasswordField, Spinner, SubmitButton, textLink } from '@/components/auth/ui';

type Status = 'idle' | 'loading' | 'success';
type FieldErrors = Partial<Record<'email' | 'password', string>>;

type Props = {
    callbackUrl: string;
    initialError?: string;
    notice?: string;
};

export function LoginForm({ callbackUrl, initialError, notice }: Props) {
    const router = useRouter();
    const passwordRef = useRef<HTMLInputElement>(null);

    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [status, setStatus] = useState<Status>('idle');
    const [error, setError] = useState<string | null>(initialError ?? null);
    const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

    // Next 16 can keep a previously visited route (and its state) alive in the
    // background. Effects re-run when the page is shown again, so always come
    // back to a clean form instead of a stale "Signed in successfully" screen.
    useEffect(() => {
        setStatus('idle');
        setPassword('');
    }, []);

    const isLoading = status === 'loading';

    async function handleSubmit(e: FormEvent<HTMLFormElement>) {
        e.preventDefault();
        if (status !== 'idle') return; // block double submits

        setError(null);
        setFieldErrors({});

        // Client-side validation (the server validates again)
        const parsed = loginSchema.safeParse({ email, password });
        if (!parsed.success) {
            const errors: FieldErrors = {};
            for (const issue of parsed.error.issues) {
                const key = issue.path[0] as keyof FieldErrors;
                if (key && !errors[key]) errors[key] = issue.message;
            }
            setFieldErrors(errors);
            return;
        }

        setStatus('loading');

        try {
            const res = await signIn('credentials', {
                ...parsed.data,
                redirect: false, // we handle the result ourselves
            });

            if (!res || res.error) {
                setError(getAuthErrorMessage(res?.code ?? res?.error));
                setPassword('');
                setStatus('idle');
                passwordRef.current?.focus();
                return;
            }

            setStatus('success');
            router.replace(callbackUrl);
            router.refresh(); // re-run server components with the new session
        } catch {
            setError('Network error. Check your connection and try again.');
            setStatus('idle');
        }
    }

    if (status === 'success') {
        return (
            <div role="status" className="flex flex-col items-center gap-3 py-8 text-center">
                <span className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-400">
                    <CheckCircle2 className="h-7 w-7" aria-hidden="true" />
                </span>
                <p className="text-lg font-semibold text-neutral-900 dark:text-neutral-50">Signed in</p>
                <p className="flex items-center gap-2 text-sm text-neutral-600 dark:text-neutral-400">
                    <Spinner /> Taking you to your dashboard…
                </p>
            </div>
        );
    }

    return (
        <form onSubmit={handleSubmit} noValidate className="space-y-5">
            {notice && !error && <Alert variant="success">{notice}</Alert>}
            {error && <Alert variant="error">{error}</Alert>}

            <Field
                id="email"
                label="Email"
                icon={Mail}
                type="email"
                autoComplete="username"
                autoFocus
                required
                disabled={isLoading}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                error={fieldErrors.email}
                placeholder="you@example.com"
            />

            <PasswordField
                id="password"
                ref={passwordRef}
                label="Password"
                autoComplete="current-password"
                required
                disabled={isLoading}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                error={fieldErrors.password}
                placeholder="Your password"
                labelAside={
                    <Link href="/auth/reset-password" className={`text-xs ${textLink}`}>
                        Forgot password?
                    </Link>
                }
            />

            <SubmitButton pending={isLoading} pendingLabel="Signing in…">
                Sign in
            </SubmitButton>
        </form>
    );
}
