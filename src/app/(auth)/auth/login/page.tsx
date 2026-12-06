import type { Metadata } from 'next';
import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { auth } from '@/lib/auth/auth';
import { LoginForm } from '@/app/(auth)/auth/login/login-form';
import { safeRedirect } from '@/lib/safe-redirect';
import { getAuthErrorMessage } from '@/lib/auth/messages';
import { AuthHeading } from '@/components/auth/auth-heading';
import { connection } from 'next/server';

export const metadata: Metadata = {
    title: 'Sign in',
};

type SearchParams = Promise<{
    callbackUrl?: string;
    error?: string;
    code?: string;
    signedOut?: string;
    reset?: string;
    activated?: string;
}>;

// Static shell: renders instantly. Only the form area waits on request data.
// Pass the searchParams *promise* down without awaiting it here, so this
// component itself stays static.
export default function LoginPage({ searchParams }: { searchParams: SearchParams }) {
    return (
        <>
            <AuthHeading title="Welcome back" description="Sign in to manage your blog." />
            <Suspense fallback={<FormSkeleton />}>
                <LoginContent searchParams={searchParams} />
            </Suspense>
        </>
    );
}

// Dynamic part: reads searchParams + cookies (session).
async function LoginContent({ searchParams }: { searchParams: SearchParams }) {
    await connection();
    const params = await searchParams;

    // "" when missing or unsafe, so we can tell "no explicit target" apart
    const requested = safeRedirect(params.callbackUrl, '');

    // Fallback only: proxy.ts already redirects signed-in users away from /login
    // before this renders. Go to the explicit target, else this role's home.
    const session = await auth();
    if (session?.user) {
        redirect(requested || '/admin');
    }

    const initialError = params.error ? getAuthErrorMessage(params.code ?? params.error) : undefined;
    const notice = params.activated
        ? 'Your account is active. Sign in to continue.'
        : params.reset
          ? 'Your password was updated. Sign in with your new password.'
          : params.signedOut
            ? 'You have been signed out.'
            : undefined;

    return (
        <LoginForm
            // Role isn't known until login succeeds. Authors sent to /admin are
            // redirected to /author by proxy.ts.
            callbackUrl={requested || '/admin'}
            initialError={initialError}
            notice={notice}
        />
    );
}

// Same height as the real form, so nothing jumps when it loads
function FormSkeleton() {
    return (
        <div className="animate-pulse space-y-5 motion-reduce:animate-none" aria-hidden="true">
            <div className="space-y-2">
                <div className="h-4 w-12 rounded bg-neutral-200 dark:bg-neutral-800" />
                <div className="h-11 rounded-lg bg-neutral-200 dark:bg-neutral-800" />
            </div>
            <div className="space-y-2">
                <div className="h-4 w-16 rounded bg-neutral-200 dark:bg-neutral-800" />
                <div className="h-11 rounded-lg bg-neutral-200 dark:bg-neutral-800" />
            </div>
            <div className="h-11 rounded-lg bg-neutral-200 dark:bg-neutral-800" />
        </div>
    );
}
