import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { AlertCircle } from 'lucide-react';
import { AuthHeading } from '@/components/auth/auth-heading';
import { BackToSignIn, primaryButton } from '@/components/auth/ui';
import { RequestForm } from './request-form';
import { NewPasswordForm } from './new-password-form';
import { isTokenValid } from '@/lib/auth/actions';
import { connection } from 'next/server';

export const metadata: Metadata = {
    title: 'Reset password',
    // Keep the token out of the Referer header if the page links or loads anything external.
    referrer: 'no-referrer',
};

type SearchParams = Promise<{ token?: string }>;

// Static shell; only the content below waits on the request.
export default function ResetPasswordPage({ searchParams }: { searchParams: SearchParams }) {
    return (
        <Suspense fallback={<Skeleton />}>
            <ResetContent searchParams={searchParams} />
        </Suspense>
    );
}

async function ResetContent({ searchParams }: { searchParams: SearchParams }) {
    const { token } = await searchParams;

    // 1. No token: ask for the email address.
    if (!token) {
        return (
            <>
                <AuthHeading
                    title="Forgot your password?"
                    description="Enter your email and we'll send you a link to choose a new one."
                />
                <RequestForm />
            </>
        );
    }

    await connection();

    // 2. Token present but unknown, used or expired.
    if (!(await isTokenValid(token))) {
        return (
            <div className="flex flex-col items-center gap-3 text-center">
                <span className="flex h-14 w-14 items-center justify-center rounded-full bg-amber-100 text-amber-600 dark:bg-amber-950 dark:text-amber-400">
                    <AlertCircle className="h-7 w-7" aria-hidden="true" />
                </span>
                <h1 className="text-2xl font-semibold tracking-tight text-neutral-900 dark:text-neutral-50">
                    This link has expired
                </h1>
                <p className="mb-3 text-sm leading-relaxed text-neutral-600 dark:text-neutral-400">
                    Reset links work once and expire after 1 hour. Request a new one to continue.
                </p>
                <Link href="/auth/reset-password" className={primaryButton}>
                    Request a new link
                </Link>
                <BackToSignIn />
            </div>
        );
    }

    // 3. Valid token: choose a new password.
    return (
        <>
            <AuthHeading title="Choose a new password" description="You'll use it to sign in right after this." />
            <NewPasswordForm token={token} />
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
            <div className="space-y-2">
                <div className="h-4 w-12 rounded bg-neutral-200 dark:bg-neutral-800" />
                <div className="h-11 rounded-lg bg-neutral-200 dark:bg-neutral-800" />
            </div>
            <div className="h-11 rounded-lg bg-neutral-200 dark:bg-neutral-800" />
        </div>
    );
}
