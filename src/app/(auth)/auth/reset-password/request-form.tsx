'use client';

import { useActionState, useState } from 'react';
import { MailCheck, Mail } from 'lucide-react';
import { Alert, BackToSignIn, Field, SubmitButton, textLink } from '@/components/auth/ui';
import { requestPasswordReset, type ForgotState } from '@/lib/auth/actions';

const initial: ForgotState = { status: 'idle' };

export function RequestForm() {
    const [state, action, pending] = useActionState(requestPasswordReset, initial);
    // Lets "Use a different email" bring the form back without losing the action state.
    const [dismissed, setDismissed] = useState<ForgotState | null>(null);

    if (state.status === 'success' && dismissed !== state) {
        return (
            <div>
                <div role="status" className="flex flex-col items-center gap-3 text-center">
                    <span className="flex h-14 w-14 items-center justify-center rounded-full bg-indigo-100 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-300">
                        <MailCheck className="h-7 w-7" aria-hidden="true" />
                    </span>
                    <h2 className="text-lg font-semibold text-neutral-900 dark:text-neutral-50">Check your inbox</h2>
                    <p className="text-sm leading-relaxed text-neutral-600 dark:text-neutral-400">
                        If an account exists for{' '}
                        <span className="font-medium text-neutral-900 dark:text-neutral-100">{state.email}</span>, we
                        sent a link to reset your password. It expires in 1 hour.
                    </p>
                    <p className="text-xs text-neutral-500">Nothing there? Check your spam folder.</p>
                    <button type="button" onClick={() => setDismissed(state)} className={`mt-2 text-sm ${textLink}`}>
                        Use a different email
                    </button>
                </div>
                <BackToSignIn />
            </div>
        );
    }

    const email = state.status === 'error' ? state.email : state.status === 'success' ? state.email : '';

    return (
        <div>
            <form action={action} noValidate className="space-y-5">
                {state.status === 'error' && state.message && <Alert variant="error">{state.message}</Alert>}

                <Field
                    id="email"
                    name="email"
                    label="Email"
                    icon={Mail}
                    type="email"
                    autoComplete="email"
                    autoFocus
                    required
                    disabled={pending}
                    defaultValue={email}
                    error={state.status === 'error' ? state.fieldErrors?.email : undefined}
                    placeholder="you@example.com"
                />

                <SubmitButton pending={pending} pendingLabel="Sending link…">
                    Send reset link
                </SubmitButton>
            </form>
            <BackToSignIn />
        </div>
    );
}
