import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { auth } from '@/lib/auth/auth';
import { AdminShell } from '@/components/admin/admin-shell';
import { getNavForRole } from '@/components/admin/admin-nav';
import { Suspense } from 'react';

export const metadata: Metadata = {
    title: { default: 'Admin', template: '%s · Admin' },
    robots: { index: false, follow: false },
};

async function AuthenticatedAdmin({ children }: { children: React.ReactNode }) {
    const session = await auth();

    if (!session?.user) {
        redirect('/login');
    }

    const { name, email, image, role } = session.user;

    // return <div className="flex min-h-screen items-center justify-center">Admin {JSON.stringify(session.user)}</div>;

    return (
        <AdminShell
            user={{
                name: name ?? 'User',
                email: email ?? '',
                image: image ?? null,
                role: role,
            }}
            nav={getNavForRole(role)}
        >
            {children}
        </AdminShell>
    );
}

function AdminLoading() {
    return <div className="flex min-h-screen items-center justify-center">Loading...</div>;
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
    return (
        <Suspense fallback={<AdminLoading />}>
            <AuthenticatedAdmin>{children}</AuthenticatedAdmin>
        </Suspense>
    );
}
