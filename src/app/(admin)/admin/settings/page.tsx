import type { Metadata } from 'next';
import { Suspense } from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import { requireRole } from '@/lib/auth/guards';
import { getSettings } from '@/lib/settings/queries';
import { SettingsForm } from './settings-form';
import { MaintenanceActions } from './maintenance-actions';

export const metadata: Metadata = { title: 'Settings' };

export default function SettingsPage() {
    return (
        <div className="mx-auto max-w-3xl space-y-8">
            <div>
                <h2 className="text-2xl font-semibold tracking-tight">Settings</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                    Manage your site details, content defaults and maintenance.
                </p>
            </div>

            <Suspense fallback={<SettingsSkeleton />}>
                <SettingsContent />
            </Suspense>
        </div>
    );
}

async function SettingsContent() {
    await requireRole(['ADMIN']); // admins only; editors are sent back to /admin
    const settings = await getSettings();

    return (
        <>
            <SettingsForm initial={settings} />
            <MaintenanceActions />
        </>
    );
}

function SettingsSkeleton() {
    return (
        <div className="space-y-6" aria-hidden="true">
            <Skeleton className="h-64 w-full rounded-xl" />
            <Skeleton className="h-48 w-full rounded-xl" />
            <Skeleton className="h-64 w-full rounded-xl" />
        </div>
    );
}
