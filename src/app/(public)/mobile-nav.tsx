'use client';

import { useEffect, useId, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ChevronDown, Menu, Search, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { getNavMenu, NavLink } from '@/lib/menus/get-menu';

type Menu = Awaited<ReturnType<typeof getNavMenu>>;

const rowClass =
    'cm-fg-2 cm-hover-surface-2 cm-hover-fg cm-focus flex min-h-11 flex-1 items-center rounded-md px-3 py-2.5 text-base font-medium transition-colors';

// Internal paths use next/link; absolute URLs, mailto: and tel: use a plain anchor
function A({
    link,
    className,
    onNavigate,
    children,
}: {
    link: NavLink;
    className: string;
    onNavigate: () => void;
    children: ReactNode;
}) {
    const newTab = link.openInNewTab ? { target: '_blank', rel: 'noopener noreferrer' } : {};
    return link.href.startsWith('/') ? (
        <Link href={link.href} className={className} onClick={onNavigate} {...newTab}>
            {children}
        </Link>
    ) : (
        <a href={link.href} className={className} onClick={onNavigate} {...newTab}>
            {children}
        </a>
    );
}

export function MobileNav({ menu }: { menu: Menu }) {
    const panelId = useId();
    const pathname = usePathname();

    // The panel is open only for the page it was opened on, so it closes by itself after navigation
    const [openFor, setOpenFor] = useState<string | null>(null);
    const open = openFor === pathname;
    const close = () => setOpenFor(null);

    const [expanded, setExpanded] = useState<number | null>(null);

    useEffect(() => {
        if (!open) return;
        const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpenFor(null);
        document.addEventListener('keydown', onKey);
        return () => document.removeEventListener('keydown', onKey);
    }, [open]);

    return (
        <>
            <Button
                type="button"
                variant="ghost"
                size="icon"
                className="cm-fg cm-hover-surface-2 lg:hidden"
                aria-label={open ? 'Close menu' : 'Open menu'}
                aria-expanded={open}
                aria-controls={panelId}
                onClick={() => setOpenFor(open ? null : pathname)}
            >
                {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </Button>

            {/* Positioned against the sticky header (no `relative` on any parent in between) */}
            {open && (
                <div
                    id={panelId}
                    className="cm-surface cm-border absolute inset-x-0 top-full max-h-[calc(100dvh-4rem)] overflow-y-auto border-b shadow-lg lg:hidden"
                >
                    <nav aria-label="Mobile" className="mx-auto max-w-7xl px-4 py-3 sm:px-6">
                        <ul className="space-y-0.5">
                            {menu.map((item) => {
                                const hasChildren = item.children.length > 0;
                                const isOpen = expanded === item.id;
                                const subId = `${panelId}-sub-${item.id}`;

                                return (
                                    <li key={item.id}>
                                        <div className="flex items-center gap-1">
                                            <A link={item} className={rowClass} onNavigate={close}>
                                                {item.label}
                                            </A>
                                            {hasChildren && (
                                                <button
                                                    type="button"
                                                    aria-label={`${isOpen ? 'Collapse' : 'Expand'} ${item.label}`}
                                                    aria-expanded={isOpen}
                                                    aria-controls={subId}
                                                    onClick={() => setExpanded(isOpen ? null : item.id)}
                                                    className="cm-fg-2 cm-hover-surface-2 cm-focus grid size-11 shrink-0 place-items-center rounded-md"
                                                >
                                                    <ChevronDown
                                                        aria-hidden="true"
                                                        className={`h-4 w-4 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                                                    />
                                                </button>
                                            )}
                                        </div>

                                        {hasChildren && isOpen && (
                                            <ul id={subId} className="cm-border ml-4 border-l pl-2">
                                                {item.children.map((child) => (
                                                    <li key={child.id}>
                                                        <A
                                                            link={child}
                                                            className={`${rowClass} text-[15px] font-normal`}
                                                            onNavigate={close}
                                                        >
                                                            {child.label}
                                                        </A>
                                                    </li>
                                                ))}
                                            </ul>
                                        )}
                                    </li>
                                );
                            })}
                        </ul>

                        <div className="cm-border mt-3 flex items-center gap-2 border-t pt-3">
                            <Link href="/search" onClick={close} className={`${rowClass} flex-none gap-2`}>
                                <Search className="h-4 w-4" aria-hidden="true" />
                                Search
                            </Link>
                            <Link
                                href="/#newsletter"
                                onClick={close}
                                className="cm-btn-brand ml-auto inline-flex min-h-11 items-center rounded-md px-5 text-sm font-semibold"
                            >
                                Subscribe
                            </Link>
                        </div>
                    </nav>
                </div>
            )}
        </>
    );
}
