import type { Metadata } from 'next';
import { Suspense } from 'react';
import { connection } from 'next/server';
import { redirect } from 'next/navigation';
import { auth } from '@/lib/auth/auth';
import { readMaintenance } from '@/lib/maintenance';
import { MaintenanceModeCard } from './maintenance-actions';

export const metadata: Metadata = { title: 'Settings', robots: { index: false } };

export default function Page() {
    return (
        <div className="mx-auto w-full max-w-3xl space-y-6 p-6">
            <div className="space-y-1">
                <h1 className="text-2xl font-semibold tracking-tight">Settings</h1>
                <p className="text-sm text-muted-foreground">Site-wide options.</p>
            </div>
            <Suspense fallback={<div className="h-48 animate-pulse rounded-xl bg-muted/40" />}>
                <Content />
            </Suspense>
        </div>
    );
}

async function Content() {
    await connection();
    const session = await auth();
    if (!session?.user) redirect('/login');
    if (session.user.role !== 'ADMIN') redirect('/admin');

    const { on } = await readMaintenance(); // always reads the database, never the proxy cache
    return <MaintenanceModeCard initialEnabled={on} />;
}
