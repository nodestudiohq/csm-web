'use client';

import type { ReactNode } from 'react';
import { setConsent, useConsent } from '@/lib/consent';

export function EmbedGate({
    children,
    provider,
    watchHref,
    className = 'aspect-video',
}: {
    children: ReactNode;
    provider: string; // "YouTube", "Anchor"
    watchHref?: string;
    className?: string; // sizes the placeholder, so the layout doesn't jump
}) {
    const { ready, consent } = useConsent();

    if (consent?.media) return <>{children}</>;
    if (!ready) return <div aria-hidden="true" className={`${className} animate-pulse bg-muted/40`} />;

    return (
        <div
            className={`${className} flex flex-col items-center justify-center gap-3 bg-[#0B1626] p-4 text-center text-white`}
        >
            <p className="max-w-sm text-sm text-white/80">
                This player is provided by {provider}, which may set cookies and receive your IP address.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-4">
                <button
                    type="button"
                    onClick={() => setConsent({ preferences: consent?.preferences ?? false, media: true })}
                    className="cm-btn-brand rounded-md px-4 py-2 text-sm font-semibold"
                >
                    Allow and play
                </button>
                {watchHref && (
                    <a
                        href={watchHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sm underline hover:text-white/80"
                    >
                        Open on {provider}
                    </a>
                )}
            </div>
        </div>
    );
}
