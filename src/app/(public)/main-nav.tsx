import type { ReactNode } from 'react';
import Link from 'next/link';
import { ChevronDown } from 'lucide-react';

import { getNavMenu, type NavLink } from '@/lib/menus/get-menu';
import { connection } from 'next/server';
import { MobileNav } from './mobile-nav';

const triggerClass =
    'cm-fg-2 cm-hover-surface-2 cm-hover-fg cm-focus inline-flex items-center gap-1 rounded-md px-3 py-2 text-sm font-medium transition-colors';

const subLinkClass =
    'cm-fg-2 cm-hover-surface-2 cm-hover-fg cm-focus block whitespace-nowrap rounded-md px-3 py-2 text-sm transition-colors';

// Internal paths use next/link; absolute URLs, mailto: and tel: use a plain anchor
function NavAnchor({ link, className, children }: { link: NavLink; className: string; children: ReactNode }) {
    const newTab = link.openInNewTab ? { target: '_blank', rel: 'noopener noreferrer' } : {};

    return link.href.startsWith('/') ? (
        <Link href={link.href} className={className} {...newTab}>
            {children}
        </Link>
    ) : (
        <a href={link.href} className={className} {...newTab}>
            {children}
        </a>
    );
}

export async function MainNav() {
    await connection();
    const menu = await getNavMenu();
    if (menu.length === 0) return null;

    return (
        <nav aria-label="Main" className="hidden lg:block">
            <ul className="flex items-center gap-1">
                {menu.map((item) => {
                    const hasChildren = item.children.length > 0;

                    return (
                        // Sub-menus open on hover and on keyboard focus (focus-within), no JS needed
                        <li key={item.id} className="group relative">
                            <NavAnchor link={item} className={triggerClass}>
                                {item.label}
                                {hasChildren && (
                                    <ChevronDown
                                        aria-hidden="true"
                                        className="h-3.5 w-3.5 transition-transform group-focus-within:rotate-180 group-hover:rotate-180"
                                    />
                                )}
                            </NavAnchor>

                            {hasChildren && (
                                <div className="invisible absolute left-0 top-full z-50 pt-2 opacity-0 transition-[opacity,visibility] group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100 motion-reduce:transition-none">
                                    <ul className="min-w-52 rounded-lg border bg-popover p-1 text-popover-foreground shadow-lg">
                                        {item.children.map((child) => (
                                            <li key={child.id}>
                                                <NavAnchor link={child} className={subLinkClass}>
                                                    {child.label}
                                                </NavAnchor>
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            )}
                        </li>
                    );
                })}
            </ul>
        </nav>
    );
}

export async function MobileNavData() {
    await connection();
    const menu = await getNavMenu();
    if (menu.length === 0) return null;
    return <MobileNav menu={menu} />;
}
