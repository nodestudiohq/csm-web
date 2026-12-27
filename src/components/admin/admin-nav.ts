// admin-nav.ts

import type { Role } from '@/types/next-auth';

export type AdminNavIcon =
    | 'dashboard'
    | 'posts'
    | 'podcast'
    | 'categories'
    | 'tags'
    | 'media'
    | 'comments'
    | 'users'
    | 'settings'
    | 'menu'
    | 'audits'
    | 'newsletter';

export type AdminNavItem = {
    title: string;
    url: string;
    icon: AdminNavIcon;
};

const authorNav: AdminNavItem[] = [
    { title: 'Dashboard', url: '/admin', icon: 'dashboard' },
    { title: 'Posts', url: '/admin/posts', icon: 'posts' },
    { title: 'Media', url: '/admin/media', icon: 'media' },
];

const editorNav: AdminNavItem[] = [
    { title: 'Dashboard', url: '/admin', icon: 'dashboard' },
    { title: 'Posts', url: '/admin/posts', icon: 'posts' },
    { title: 'Podcasts', url: '/admin/podcasts', icon: 'podcast' },
    { title: 'Categories', url: '/admin/categories', icon: 'categories' },
    { title: 'Tags', url: '/admin/tags', icon: 'tags' },
    { title: 'Media', url: '/admin/media', icon: 'media' },
    { title: 'Comments', url: '/admin/comments', icon: 'comments' },
    { title: 'Menu', url: '/admin/menu', icon: 'menu' },
    { title: 'Newsletters', url: '/admin/newsletters', icon: 'newsletter' },
];

const adminOnlyNav: AdminNavItem[] = [
    { title: 'Users', url: '/admin/users', icon: 'users' },
    { title: 'Audits', url: '/admin/audits', icon: 'audits' },
    { title: 'Settings', url: '/admin/settings', icon: 'settings' },
];

const nav: Record<Role, AdminNavItem[]> = {
    ADMIN: [...editorNav, ...adminOnlyNav],
    EDITOR: editorNav,
    AUTHOR: authorNav,
};

export function getNavForRole(role: Role) {
    return nav[role] ?? [];
}
