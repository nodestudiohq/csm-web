import type { Metadata } from 'next';
import { Suspense } from 'react';
import { connection } from 'next/server';
import { Clock, Mail, ShieldCheck } from 'lucide-react';
import { PageHeader } from '@/components/page-header';
import { NewsletterBand } from '@/components/public/newsletter-band';
import { ContactForm } from './contact-form';
import { issueFormToken } from '@/lib/form-token';

export const metadata: Metadata = {
    title: 'Contact us',
    description: 'Send a message to the CyberSecurity Magazine team: tips, corrections, advertising and feedback.',
    alternates: { canonical: '/contact-us' },
};

export default function Page() {
    return (
        <main>
            <PageHeader
                crumbs={[{ label: 'Contact us' }]}
                title="Contact us"
                description="Story tips, corrections, partnerships or feedback. We read every message."
            />

            <section className="mx-auto grid max-w-7xl gap-10 px-4 py-10 sm:px-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
                <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-muted/40" />}>
                    <FormWithToken />
                </Suspense>

                <aside aria-label="Contact information" className="space-y-4 lg:self-start">
                    {[
                        { icon: Clock, title: 'Reply time', text: 'We usually answer within 1 to 2 working days.' },
                        {
                            icon: Mail,
                            title: 'Corrections and tips',
                            text: 'Mention the article title or link so we can find it quickly.',
                        },
                        { icon: ShieldCheck, title: 'Your privacy', text: 'Your email is used only to reply to you.' },
                    ].map(({ icon: Icon, title, text }) => (
                        <div key={title} className="cm-surface cm-border flex gap-3 rounded-2xl border p-5">
                            <span className="cm-surface-2 grid size-10 shrink-0 place-items-center rounded-full">
                                <Icon className="size-5" aria-hidden="true" />
                            </span>
                            <div>
                                <p className="font-semibold">{title}</p>
                                <p className="cm-fg-2 mt-0.5 text-sm">{text}</p>
                            </div>
                        </div>
                    ))}
                </aside>
            </section>

            <NewsletterBand />
        </main>
    );
}

async function FormWithToken() {
    await connection(); // a fresh token for every request, never baked into a cached page
    return <ContactForm token={issueFormToken()} />;
}
