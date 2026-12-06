// admin-shell.tsx

'use client';

import { SidebarInset, SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar';

import { AdminSidebar, type AdminUser } from './admin-sidebar';
import type { AdminNavItem } from './admin-nav';

type AdminShellProps = {
    children: React.ReactNode;
    user: AdminUser;
    nav: AdminNavItem[];
};

export function AdminShell({ children, user, nav }: AdminShellProps) {
    return (
        <SidebarProvider>
            <AdminSidebar user={user} nav={nav} />

            <SidebarInset>
                <header className="flex h-14 shrink-0 items-center gap-2 border-b px-4">
                    <SidebarTrigger />
                </header>

                <main className="flex-1 p-6">{children}</main>
            </SidebarInset>
        </SidebarProvider>
    );
}
