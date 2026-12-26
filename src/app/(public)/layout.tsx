// app/layout.tsx
import type { Metadata, Viewport } from 'next';
import Link from 'next/link';
import { Search, Shield } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { ThemeToggle } from '@/components/theme-toggle';
import '../theme.css'; // must come after globals.css
import { env } from '@/env';
import { Suspense } from 'react';
import { MainNav, MobileNavData } from './main-nav';

export const metadata: Metadata = {
    metadataBase: new URL(env.APP_URL),
    title: {
        default: 'CyberSecurity Magazine | News, analysis and advisories',
        template: '%s',
    },
    description:
        'Independent reporting on breaches, vulnerabilities, threat actors and defence strategy for security teams.',
    applicationName: 'CyberSecurity Magazine',
    openGraph: { type: 'website', siteName: 'CyberSecurity Magazine', locale: 'en_IN' },
    twitter: { card: 'summary_large_image' },
    robots: { index: true, follow: true },
};

export const viewport: Viewport = {
    width: 'device-width',
    initialScale: 1,
    themeColor: [
        { media: '(prefers-color-scheme: light)', color: '#F6F8FB' },
        { media: '(prefers-color-scheme: dark)', color: '#0A1220' },
    ],
};

const LANGS = [
    { label: 'EN', name: 'English', href: 'https://cybersecurity-magazine.com', lang: 'en' },
    { label: 'JA', name: '日本語', href: 'https://ja.cybersecurity-magazine.com/', lang: 'ja' },
];

// The strip and the footer stay dark in both themes, like a masthead.
function ThreatStrip() {
    return (
        <div className="bg-[#0B1626] text-[13px] text-[#B7C4D6]">
            <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-2 sm:px-6">
                <p className="flex items-center gap-2">
                    <span className="relative flex h-2 w-2">
                        <span className="absolute inline-flex h-full w-full rounded-full bg-[#E9A800] opacity-70 motion-safe:animate-ping" />
                        <span className="relative inline-flex h-2 w-2 rounded-full bg-[#E9A800]" />
                    </span>
                    <span>
                        Languages: <strong className="font-semibold text-white"></strong>
                    </span>
                </p>
                <nav aria-label="Language" className="flex items-center gap-1">
                    {LANGS.map((l) => (
                        <a
                            key={l.lang}
                            href={l.href}
                            hrefLang={l.lang}
                            title={l.name}
                            className={`rounded px-2 py-0.5 transition-colors hover:text-white focus-visible:outline focus-visible:outline-white ${
                                l.lang === 'en' ? 'bg-white/10 font-semibold text-white' : ''
                            }`}
                        >
                            {l.label}
                        </a>
                    ))}
                </nav>
            </div>
        </div>
    );
}

function SiteHeader() {
    return (
        <header className="cm-glass cm-border sticky top-0 z-40 border-b backdrop-blur">
            <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-6 px-4 sm:px-6">
                <Link href="/" className="cm-focus flex items-center gap-2.5">
                    <span
                        className="cm-fg-bg grid h-8 w-8 place-items-center rounded-lg"
                        style={{ background: 'white', color: 'var(--cm-bg)' }}
                    >
                        <img src={'/favicon.ico'} className="size-5" />
                    </span>
                    <span className="cm-fg text-lg font-extrabold tracking-tight [font-family:var(--font-display)]">
                        CyberSecurity <span className="cm-brand-text">Magazine</span>
                    </span>
                </Link>

                {/* <nav aria-label="Topics" className="hidden items-center gap-1 lg:flex">
                    <Suspense fallback={<div className="hidden lg:block" aria-hidden="true" />}>
                        <MainNav />
                    </Suspense>
                </nav>

                <div className="flex items-center gap-1.5">
                    <Button
                        variant="ghost"
                        size="icon"
                        nativeButton={false}
                        aria-label="Search"
                        className="cm-fg cm-hover-surface-2"
                        render={<Link href="/search" />}
                    >
                        <Search className="h-4 w-4" />
                    </Button>
                    <ThemeToggle />
                    <Button
                        nativeButton={false}
                        className="cm-btn-brand ml-1 hidden sm:inline-flex"
                        render={<Link href="/#newsletter" />}
                    >
                        Subscribe
                    </Button>
                </div> */}

                {/* desktop: a div, not a second <nav>, because MainNav renders its own <nav> */}
                <div className="hidden items-center gap-1 lg:flex">
                    <Suspense fallback={<div aria-hidden="true" />}>
                        <MainNav />
                    </Suspense>
                </div>

                <div className="flex items-center gap-1.5">
                    <Button
                        variant="ghost"
                        size="icon"
                        nativeButton={false}
                        aria-label="Search"
                        className="cm-fg cm-hover-surface-2"
                        render={<Link href="/search" />}
                    >
                        <Search className="h-4 w-4" />
                    </Button>
                    <ThemeToggle />
                    <Button
                        nativeButton={false}
                        className="cm-btn-brand ml-1 hidden sm:inline-flex"
                        render={<Link href="/#newsletter" />}
                    >
                        Subscribe
                    </Button>

                    {/* hamburger: phones and tablets only */}
                    <Suspense fallback={<span aria-hidden="true" className="size-9 lg:hidden" />}>
                        <MobileNavData />
                    </Suspense>
                </div>
            </div>
        </header>
    );
}

function SiteFooter() {
    return (
        <footer className="border-t border-white/10 bg-[#0B1626] text-sm text-[#9FB0C6]">
            <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
                <div>
                    <p className="text-lg font-extrabold text-white [font-family:var(--font-display)]">
                        CyberSecurity Magazine
                    </p>
                    <p className="mt-3 max-w-xs leading-relaxed">
                        Independent reporting for the people who defend networks, products and data.
                    </p>
                </div>
                <div>
                    <p className="font-semibold text-white">Topics</p>
                    <ul className="mt-3 space-y-2">
                        {/* {TOPICS.slice(0, 4).map((t) => (
                            <li key={t.slug}>
                                <Link href={`/category/${t.slug}`} className="hover:text-white">
                                    {t.name}
                                </Link>
                            </li>
                        ))} */}
                    </ul>
                </div>
                <div>
                    <p className="font-semibold text-white">Magazine</p>
                    {/* <ul className="mt-3 space-y-2">
                        <li>
                            <Link href="/about" className="hover:text-white">
                                About
                            </Link>
                        </li>
                        <li>
                            <Link href="/contact" className="hover:text-white">
                                Contact
                            </Link>
                        </li>
                        <li>
                            <Link href="/advisories" className="hover:text-white">
                                Advisories
                            </Link>
                        </li>
                        <li>
                            <Link href="/#newsletter" className="hover:text-white">
                                Newsletter
                            </Link>
                        </li>
                    </ul> */}
                </div>
                <div>
                    <p className="font-semibold text-white">Read in</p>
                    <ul className="mt-3 space-y-2">
                        {LANGS.map((l) => (
                            <li key={l.lang}>
                                <a href={l.href} hrefLang={l.lang} className="hover:text-white">
                                    {l.name}
                                </a>
                            </li>
                        ))}
                    </ul>
                </div>
            </div>
            <Separator className="bg-white/10" />
            <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-5 text-[13px] sm:px-6">
                <p>© 2026 CyberSecurity Magazine. Published by River Publishers.</p>
                <div className="flex gap-5">
                    <Link href="/privacy-policy" className="hover:text-white">
                        Privacy policy
                    </Link>
                    <Link href="/terms" className="hover:text-white">
                        Terms
                    </Link>
                </div>
            </div>
        </footer>
    );
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
    return (
        // suppressHydrationWarning is required by next-themes (it sets the class before hydration)
        <div>
            <ThreatStrip />
            <SiteHeader />
            <div id="main">{children}</div>
            <SiteFooter />
        </div>
    );
}
