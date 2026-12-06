import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { PenLine, Search, Send, type LucideIcon } from 'lucide-react';

// Change this to your blog's name.
const BRAND = 'CSM';

// Applies to every page under /auth (login, reset-password, activation).
// Pages only set their own `title`, e.g. "Sign in" becomes "Sign in · Blog Studio".
export const metadata: Metadata = {
    title: { template: `%s · ${BRAND}`, default: BRAND },
    robots: { index: false, follow: false },
};

// Static layout: nothing here reads request data, so it never blocks the pages inside it.
export default function AuthLayout({ children }: { children: ReactNode }) {
    return (
        <div className="grid min-h-dvh lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
            <BrandPanel />

            <main className="flex flex-col bg-neutral-50 dark:bg-neutral-950">
                <div className="flex items-center gap-2.5 px-6 pt-6 lg:hidden">
                    <Mark />
                    <span className="font-semibold text-neutral-900 dark:text-neutral-50">{BRAND}</span>
                </div>

                <div className="flex flex-1 items-center justify-center px-6 py-12">
                    <div className="w-full max-w-sm">{children}</div>
                </div>
            </main>
        </div>
    );
}

function Mark() {
    return (
        <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-600 text-white">
            <PenLine className="h-4 w-4" aria-hidden="true" />
        </span>
    );
}

const FEATURES: { icon: LucideIcon; title: string; text: string }[] = [
    { icon: PenLine, title: 'Rich editor', text: 'Format text, add images and edit the HTML directly.' },
    { icon: Search, title: 'Built-in SEO', text: 'Set titles, descriptions and slugs for every post.' },
    { icon: Send, title: 'Draft or publish', text: 'Save drafts and publish when you are ready.' },
];

function BrandPanel() {
    return (
        <aside className="relative hidden flex-col justify-between overflow-hidden bg-indigo-950 p-12 text-indigo-100 lg:flex">
            {/* one soft light, nothing else */}
            <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-32 -top-32 h-96 w-96 rounded-full bg-indigo-500/20 blur-3xl"
            />

            <div className="relative flex items-center gap-2.5">
                <Mark />
                <span className="font-semibold text-white">{BRAND}</span>
            </div>

            <div className="relative max-w-md">
                <h2 className="text-4xl font-semibold leading-[1.1] tracking-tight text-white xl:text-5xl">
                    Write, edit and publish in one place.
                </h2>
                <p className="mt-4 text-base leading-relaxed text-indigo-200/80">
                    Everything you need to run your blog, without the clutter.
                </p>

                <ul className="mt-10 space-y-5">
                    {FEATURES.map(({ icon: Icon, title, text }) => (
                        <li key={title} className="flex gap-4">
                            <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-white/10 text-indigo-100">
                                <Icon className="size-4" aria-hidden="true" />
                            </span>
                            <div>
                                <p className="text-sm font-medium text-white">{title}</p>
                                <p className="mt-0.5 text-sm text-indigo-200/70">{text}</p>
                            </div>
                        </li>
                    ))}
                </ul>
            </div>

            <p className="relative text-xs text-indigo-300/60">Secure sign-in for authors and admins.</p>
        </aside>
    );
}
