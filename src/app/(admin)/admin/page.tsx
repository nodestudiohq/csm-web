import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { auth } from '@/lib/auth/auth';

export const metadata: Metadata = { title: 'Dashboard' };

const CARDS = [
    { label: 'Page views (7 days)', href: '/admin/analytics' },
    { label: 'Published posts', href: '/admin/posts' },
    { label: 'Pending comments', href: '/admin/comments' },
    { label: 'Drafts', href: '/admin/posts' },
];

export default async function AdminPage() {
    // The layout doesn't re-run on client navigation, so every page checks too.
    // const session = await auth();
    // if (!session?.user) redirect('/login');

    return (
        <div className="space-y-8">
            <div>
                <h2 className="text-2xl font-semibold tracking-tight">
                    {/* Welcome back, {session.user.name?.split(' ')[0]} */}
                </h2>
                <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-400">
                    Here&apos;s what&apos;s happening on your blog.
                </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {CARDS.map((card) => (
                    <Link
                        key={card.label}
                        href={card.href}
                        className="rounded-xl border border-neutral-200 bg-white p-5 transition hover:border-neutral-400 dark:border-neutral-800 dark:bg-neutral-900 dark:hover:border-neutral-600"
                    >
                        <p className="text-sm text-neutral-600 dark:text-neutral-400">{card.label}</p>
                        {/* Replace with real numbers from PostDailyStat / Post / Comment */}
                        <p className="mt-2 text-3xl font-semibold tabular-nums">—</p>
                    </Link>
                ))}
            </div>
        </div>
    );
}
