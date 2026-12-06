'use client';

import Link from 'next/link';
import { useActionState } from 'react';
import { Mail } from 'lucide-react';
import { Alert, BackToSignIn, SubmitButton, textLink } from '@/components/auth/ui';
import { activateAccount, type ActivateState } from '@/lib/auth/actions';

const initial: ActivateState = { status: 'idle' };

export function ActivateForm({ token }: { token: string }) {
    const [state, action, pending] = useActionState(activateAccount, initial);

    return (
        <div>
            <form action={action} className="space-y-5">
                <input type="hidden" name="token" value={token} />

                {state.status === 'error' && (
                    <Alert variant="error">
                        {state.message}
                        {state.tokenInvalid && (
                            <>
                                {' '}
                                <Link href="/auth/activate" className={textLink}>
                                    Request a new link
                                </Link>
                            </>
                        )}
                    </Alert>
                )}

                <div className="flex items-center gap-3 rounded-lg border border-neutral-200 bg-white px-3.5 py-3 dark:border-neutral-800 dark:bg-neutral-900">
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-300">
                        <Mail className="size-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                        <p className="text-xs text-neutral-500 dark:text-neutral-400">Account</p>
                        <p className="truncate text-sm font-medium text-neutral-900 dark:text-neutral-50">email</p>
                    </div>
                </div>

                <SubmitButton pending={pending} pendingLabel="Activating…">
                    Activate account
                </SubmitButton>
            </form>
            <BackToSignIn />
        </div>
    );
}
