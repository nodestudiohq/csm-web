import type { Metadata } from 'next';
import { Suspense } from 'react';
import { connection } from 'next/server';
import { Wrench } from 'lucide-react';
import { readMaintenance } from '@/lib/maintenance';

export const metadata: Metadata = {
    title: 'Back soon',
    robots: { index: false, follow: false },
};

export default function Page() {
    return (
        <main className="mx-auto flex min-h-[70vh] max-w-xl items-center px-4 py-24 sm:px-6">
            <Suspense fallback={<Card message="" />}>
                <Content />
            </Suspense>
        </main>
    );
}

async function Content() {
    await connection();
    let message = '';
    try {
        message = (await readMaintenance()).message;
    } catch {
        // show the default text
    }
    return <Card message={message} />;
}

function Card({ message }: { message: string }) {
    return (
        <div className="cm-surface cm-border flex w-full flex-col items-center gap-4 rounded-2xl border p-10 text-center">
            <span className="cm-surface-2 grid size-14 place-items-center rounded-full">
                <Wrench className="size-6" aria-hidden="true" />
            </span>
            <h1 className="text-3xl font-extrabold tracking-tight [font-family:var(--font-display)]">
                We’ll be right back
            </h1>
            <p className="cm-fg-2 whitespace-pre-line">
                {message || 'We’re doing some scheduled maintenance. Please check back in a little while.'}
            </p>
        </div>
    );
}
