// components/newsletter-widget.tsx (server component; compact version for sidebars)
import { NewsletterForm } from '@/components/public/newsletter-form';
import { GRID } from '@/lib/ui';

export function NewsletterWidget({ id = 'sidebar' }: { id?: string }) {
    return (
        <section
            aria-labelledby={`${id}-newsletter-title`}
            className="relative isolate overflow-hidden rounded-2xl bg-[#0B1626] p-6 text-white ring-1 ring-white/10"
        >
            <div aria-hidden="true" className="absolute inset-0 -z-10 opacity-60" style={GRID} />
            <div
                aria-hidden="true"
                className="absolute -top-16 -right-16 -z-10 h-44 w-44 rounded-full bg-[#D62839]/30 blur-3xl"
            />

            <h2
                id={`${id}-newsletter-title`}
                className="text-2xl leading-tight font-extrabold tracking-tight [font-family:var(--font-display)]"
            >
                Get the weekly briefing
            </h2>
            <p className="mt-2 mb-4 text-sm leading-relaxed text-white/75">
                Breaches, patches and analysis in one email every Friday. Unsubscribe any time.
            </p>

            <NewsletterForm compact />
        </section>
    );
}
