import type { Metadata } from 'next';
import { Suspense } from 'react';
import { AlertCircle } from 'lucide-react';
import { AuthHeading } from '@/components/auth/auth-heading';
import { ActivateForm } from './activate-form';
import { ResendForm } from './resend-form';
import { isTokenValid } from '@/lib/auth/actions';
import { connection } from 'next/server';

export const metadata: Metadata = {
    title: 'Activate account',
    // Keep the token out of the Referer header if the page links or loads anything external.
    referrer: 'no-referrer',
};

type SearchParams = Promise<{ token?: string }>;

// Static shell; only the content below waits on the request.
export default function ActivatePage({ searchParams }: { searchParams: SearchParams }) {
    return (
        <Suspense fallback={<Skeleton />}>
            <ActivateContent searchParams={searchParams} />
        </Suspense>
    );
}

async function ActivateContent({ searchParams }: { searchParams: SearchParams }) {
    const { token } = await searchParams;

    // 1. No token in the URL.
    if (!token) {
        return (
            <>
                <AuthHeading
                    title="Activate your account"
                    description="Open the link in your activation email, or request a new one below."
                />
                <ResendForm />
            </>
        );
    }

    await connection();
    // 2. Check the token against the database (read-only).
    const record = await isTokenValid(token);
    // Unknown, expired or already used. A used link lands here too, so mention signing in.
    if (!record) {
        return (
            <>
                <div className="mb-8 flex flex-col items-center gap-3 text-center">
                    <span className="flex size-14 items-center justify-center rounded-full bg-amber-100 text-amber-600 dark:bg-amber-950 dark:text-amber-400">
                        <AlertCircle className="size-7" aria-hidden="true" />
                    </span>
                    <h1 className="text-2xl font-semibold tracking-tight text-neutral-900 dark:text-neutral-50">
                        This link no longer works
                    </h1>
                    <p className="text-sm leading-relaxed text-neutral-600 dark:text-neutral-400">
                        Activation links work once and expire after 24 hours. If you already activated your account,
                        just sign in. Otherwise request a new link.
                    </p>
                </div>
                <ResendForm />
            </>
        );
    }

    // 3. Valid: ask for one click to confirm. Activating on page load would let email
    //    security scanners and link previews use up the token before the person does.
    return (
        <>
            <AuthHeading title="Activate your account" description="Confirm to finish setting up your account." />
            <ActivateForm token={token} />
        </>
    );
}

function Skeleton() {
    return (
        <div className="animate-pulse space-y-5 motion-reduce:animate-none" aria-hidden="true">
            <div className="mb-8 space-y-3">
                <div className="h-7 w-2/3 rounded bg-neutral-200 dark:bg-neutral-800" />
                <div className="h-4 w-full rounded bg-neutral-200 dark:bg-neutral-800" />
            </div>
            <div className="h-16 rounded-lg bg-neutral-200 dark:bg-neutral-800" />
            <div className="h-11 rounded-lg bg-neutral-200 dark:bg-neutral-800" />
        </div>
    );
}
