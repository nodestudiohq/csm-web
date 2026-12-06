'use client';

import { useActionState, useState } from 'react';
import { Mail, MailCheck } from 'lucide-react';
import { Alert, BackToSignIn, Field, SubmitButton, textLink } from '@/components/auth/ui';

export function ResendForm() {
    return (
        <div>
            <div role="status" className="flex flex-col items-center gap-3 text-center">
                <span className="flex size-14 items-center justify-center rounded-full bg-indigo-100 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-300">
                    <MailCheck className="size-7" aria-hidden="true" />
                </span>
                <h2 className="text-lg font-semibold text-neutral-900 dark:text-neutral-50">Check your inbox</h2>
                <p className="text-sm leading-relaxed text-neutral-600 dark:text-neutral-400">
                    If <span className="font-medium text-neutral-900 dark:text-neutral-100">account</span> is waiting to
                    be activated, we sent a new link. It expires in 5 min.
                </p>
                <button type="button">Use a different email</button>
            </div>
            <BackToSignIn />
        </div>
    );
}
