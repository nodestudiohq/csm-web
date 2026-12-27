// admin-sidebar.tsx

'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { signOut } from 'next-auth/react';
import {
    File,
    FileText,
    FolderTree,
    Image as ImageIcon,
    LayoutDashboard,
    ListClock,
    LogOut,
    Menu,
    MessageSquare,
    MicAudioLines,
    Newspaper,
    Settings,
    Tag,
    Users,
} from 'lucide-react';

import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarGroup,
    SidebarGroupContent,
    SidebarGroupLabel,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
} from '@/components/ui/sidebar';

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';

import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuGroup,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

import type { Role } from '@/types/next-auth';
import type { AdminNavIcon, AdminNavItem } from './admin-nav';

export type AdminUser = {
    name: string;
    email: string;
    image: string | null;
    role: Role;
};

type AdminSidebarProps = {
    user: AdminUser;
    nav: AdminNavItem[];
};

const icons = {
    dashboard: LayoutDashboard,
    posts: FileText,
    podcast: MicAudioLines,
    categories: FolderTree,
    tags: Tag,
    media: ImageIcon,
    comments: MessageSquare,
    users: Users,
    settings: Settings,
    menu: Menu,
    audits: ListClock,
    newsletter: Newspaper,
} as const satisfies Record<AdminNavIcon, React.ComponentType>;

function NavIcon({ name }: { name: AdminNavItem['icon'] }) {
    const Icon = icons[name];

    return <Icon />;
}

function getInitials(name: string) {
    return name
        .split(' ')
        .filter(Boolean)
        .map((part) => part[0])
        .join('')
        .slice(0, 2)
        .toUpperCase();
}

export function AdminSidebar({ user, nav }: AdminSidebarProps) {
    const pathname = usePathname();

    const isActive = (url: string) => (url === '/admin' ? pathname === url : pathname.startsWith(url));

    return (
        <Sidebar collapsible="icon">
            {/* Header */}
            <SidebarHeader>
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton size="lg" tooltip="Admin" render={<Link href="/admin" />}>
                            <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                                A
                            </div>

                            <div className="grid flex-1 text-left text-sm leading-tight">
                                <span className="truncate font-semibold">Admin Panel</span>
                                <span className="truncate text-xs text-muted-foreground">CMS</span>
                            </div>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarHeader>

            {/* Navigation */}
            <SidebarContent>
                <SidebarGroup>
                    <SidebarGroupLabel>Management</SidebarGroupLabel>

                    <SidebarGroupContent>
                        <SidebarMenu>
                            {nav.map((item) => (
                                <SidebarMenuItem key={item.url}>
                                    <SidebarMenuButton
                                        tooltip={item.title}
                                        isActive={isActive(item.url)}
                                        render={<Link href={item.url} />}
                                    >
                                        <NavIcon name={item.icon} />
                                        <span>{item.title}</span>
                                    </SidebarMenuButton>
                                </SidebarMenuItem>
                            ))}
                        </SidebarMenu>
                    </SidebarGroupContent>
                </SidebarGroup>
            </SidebarContent>

            {/* User */}
            <SidebarFooter>
                <SidebarMenu>
                    <SidebarMenuItem>
                        <DropdownMenu>
                            <DropdownMenuTrigger
                                render={<SidebarMenuButton size="lg" className="data-popup-open:bg-sidebar-accent" />}
                            >
                                <Avatar className="size-8">
                                    <AvatarImage src={user.image ?? undefined} alt={user.name} />
                                    <AvatarFallback>{getInitials(user.name)}</AvatarFallback>
                                </Avatar>

                                <div className="grid flex-1 text-left text-sm leading-tight">
                                    <span className="truncate font-medium">{user.name}</span>
                                    <span className="truncate text-xs text-muted-foreground">{user.email}</span>
                                </div>
                            </DropdownMenuTrigger>

                            <DropdownMenuContent side="top" align="start" className="w-64">
                                <DropdownMenuGroup>
                                    <DropdownMenuLabel>
                                        <div className="flex flex-col">
                                            <span>{user.name}</span>
                                            <span className="text-xs font-normal text-muted-foreground">
                                                {user.email}
                                            </span>
                                            <span className="mt-1 text-xs font-normal text-muted-foreground">
                                                {user.role}
                                            </span>
                                        </div>
                                    </DropdownMenuLabel>
                                </DropdownMenuGroup>

                                <DropdownMenuSeparator />

                                {user.role === 'ADMIN' && (
                                    <DropdownMenuItem render={<Link href="/admin/settings" />}>
                                        <Settings />
                                        <span>Settings</span>
                                    </DropdownMenuItem>
                                )}

                                <DropdownMenuItem onClick={() => signOut()}>
                                    <LogOut />
                                    <span>Sign out</span>
                                </DropdownMenuItem>
                            </DropdownMenuContent>
                        </DropdownMenu>
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarFooter>
        </Sidebar>
    );
}
