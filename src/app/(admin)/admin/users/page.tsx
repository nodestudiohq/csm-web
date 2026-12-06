import type { Metadata } from 'next';
import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { Skeleton } from '@/components/ui/skeleton';
import { requireRole } from '@/lib/auth/guards';
import { getUserOptions, getUsersPage } from '@/lib/users/queries';
import { PAGE_SIZE, ROLES, type UserRole } from '@/lib/users/schema';
import { UsersManager } from './users-manager';

export const metadata: Metadata = { title: 'Users' };

type Raw = string | string[] | undefined;
type SearchParams = Promise<{ q?: Raw; role?: Raw; page?: Raw }>;
const first = (v: Raw) => (Array.isArray(v) ? v[0] : v);

export default function UsersPage({ searchParams }: { searchParams: SearchParams }) {
    return (
        <div className="space-y-6">
            <div>
                <h2 className="text-2xl font-semibold tracking-tight">Users</h2>
                <p className="mt-1 text-sm text-muted-foreground">Manage admins, editors and authors.</p>
            </div>

            <Suspense fallback={<UsersSkeleton />}>
                <UsersContent searchParams={searchParams} />
            </Suspense>
        </div>
    );
}

async function UsersContent({ searchParams }: { searchParams: SearchParams }) {
    const session = await requireRole(['ADMIN']);
    const sp = await searchParams;

    const q = (first(sp.q) ?? '').trim().slice(0, 100);
    const rawRole = first(sp.role);
    const role = ROLES.find((r) => r === rawRole) as UserRole | undefined;
    const page = Math.max(1, parseInt(first(sp.page) ?? '1', 10) || 1);

    const [{ users, total }, options] = await Promise.all([getUsersPage({ q, role, page }), getUserOptions()]);
    const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));

    // Page number past the end (e.g. after deleting the last user on a page)
    if (page > pages) {
        const params = new URLSearchParams();
        if (q) params.set('q', q);
        if (role) params.set('role', role);
        if (pages > 1) params.set('page', String(pages));
        redirect(params.size ? `/admin/users?${params}` : '/admin/users');
    }

    return (
        <UsersManager
            users={users}
            total={total}
            page={page}
            pages={pages}
            q={q}
            role={role ?? 'all'}
            currentUserId={Number(session.user.id)}
            options={options}
        />
    );
}

function UsersSkeleton() {
    return (
        <div className="space-y-3" aria-hidden="true">
            <div className="flex justify-between gap-3">
                <Skeleton className="h-9 w-72" />
                <Skeleton className="h-9 w-32" />
            </div>
            <Skeleton className="h-80 w-full rounded-xl" />
        </div>
    );
}
