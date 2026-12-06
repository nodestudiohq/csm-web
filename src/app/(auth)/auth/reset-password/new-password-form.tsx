'use client';

import Link from 'next/link';
import { useActionState, useState } from 'react';
import { Alert, BackToSignIn, PasswordField, PasswordStrength, SubmitButton, textLink } from '@/components/auth/ui';
import { resetPassword, type NewPasswordState } from '@/lib/auth/actions';

const initial: NewPasswordState = { status: 'idle' };

export function NewPasswordForm({ token }: { token: string }) {
    const [state, action, pending] = useActionState(resetPassword, initial);
    const [password, setPassword] = useState('');
    const [confirm, setConfirm] = useState('');

    const mismatch = confirm.length > 0 && confirm !== password;
    const errors = state.status === 'error' ? state.fieldErrors : undefined;

    return (
        <div>
            <form action={action} noValidate className="space-y-5">
                <input type="hidden" name="token" value={token} />

                {state.status === 'error' && state.message && (
                    <Alert variant="error">
                        {state.message}
                        {state.tokenInvalid && (
                            <>
                                {' '}
                                <Link href="/auth/reset-password" className={textLink}>
                                    Request a new link
                                </Link>
                            </>
                        )}
                    </Alert>
                )}

                <div className="space-y-3">
                    <PasswordField
                        id="password"
                        name="password"
                        label="New password"
                        autoComplete="new-password"
                        autoFocus
                        required
                        disabled={pending}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        error={errors?.password}
                        placeholder="At least 6 characters"
                    />
                    <PasswordStrength value={password} />
                </div>

                <PasswordField
                    id="confirmPassword"
                    name="confirmPassword"
                    label="Confirm new password"
                    autoComplete="new-password"
                    required
                    disabled={pending}
                    value={confirm}
                    onChange={(e) => setConfirm(e.target.value)}
                    error={mismatch ? 'Passwords do not match.' : errors?.confirmPassword}
                    placeholder="Re-enter your password"
                />

                <SubmitButton pending={pending} pendingLabel="Updating password…" disabled={mismatch}>
                    Update password
                </SubmitButton>
            </form>
            <BackToSignIn />
        </div>
    );
}
