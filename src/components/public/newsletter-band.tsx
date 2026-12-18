// components/newsletter-band.tsx (server component; dark band in both themes)
import { ArrowRight, Check, Mail, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { NewsletterForm } from './newsletter-form';

const GRID = {
    backgroundImage:
        'linear-gradient(rgba(255,255,255,.07) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.07) 1px,transparent 1px)',
    backgroundSize: '32px 32px',
    // fade the grid out toward the edges
    maskImage: 'radial-gradient(ellipse at center, black 30%, transparent 75%)',
    WebkitMaskImage: 'radial-gradient(ellipse at center, black 30%, transparent 75%)',
};

const PERKS = [
    'The week’s biggest breaches, explained',
    'Critical patches and vulnerabilities to act on',
    'One expert analysis piece, every Friday',
];

export function NewsletterBand() {
    return (
        <section
            id="newsletter"
            aria-labelledby="newsletter-title"
            className="mx-auto max-w-7xl scroll-mt-24 px-4 py-16 sm:px-6"
        >
            <div className="relative isolate overflow-hidden rounded-3xl bg-[#0B1626] px-6 py-12 text-white ring-1 ring-white/10 sm:px-12 md:py-16">
                {/* background decoration */}
                <div aria-hidden="true" className="absolute inset-0 -z-10 opacity-70" style={GRID} />
                <div
                    aria-hidden="true"
                    className="absolute -top-28 -right-20 -z-10 h-80 w-80 rounded-full bg-[#D62839]/30 blur-3xl"
                />
                <div
                    aria-hidden="true"
                    className="absolute -bottom-32 -left-24 -z-10 h-80 w-80 rounded-full bg-[#1F7A70]/30 blur-3xl"
                />

                <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
                    {/* Copy */}
                    <div>
                        <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-semibold tracking-wide text-white/90 uppercase">
                            <span className="relative flex h-2 w-2">
                                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#D62839] opacity-75" />
                                <span className="relative inline-flex h-2 w-2 rounded-full bg-[#D62839]" />
                            </span>
                            Weekly briefing
                        </span>

                        <h2
                            id="newsletter-title"
                            className="mt-5 text-3xl leading-tight font-extrabold tracking-tight [font-family:var(--font-display)] md:text-4xl lg:text-5xl"
                        >
                            The week in security, in one email
                        </h2>
                        <p className="mt-4 max-w-md text-white/75">
                            Breaches, patches and analysis, sent every Friday. Unsubscribe whenever you like.
                        </p>

                        <ul className="mt-6 space-y-3">
                            {PERKS.map((perk) => (
                                <li key={perk} className="flex items-start gap-3 text-sm text-white/85">
                                    <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-[#1F7A70]/80">
                                        <Check className="h-3 w-3" aria-hidden="true" />
                                    </span>
                                    {perk}
                                </li>
                            ))}
                        </ul>
                    </div>

                    {/* Form card */}
                    {/* Form card */}
                    <NewsletterForm />
                </div>
            </div>
        </section>
    );
}
