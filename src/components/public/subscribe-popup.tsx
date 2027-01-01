'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { NewsletterForm } from '@/components/public/newsletter-form';
import { useConsent } from '@/lib/consent';
import { popupSnoozedUntil, snoozeSubscribePopup } from '@/lib/subscribe-popup';

const SKIP = ['/admin', '/auth', '/login', '/maintenance', '/newsletters', '/subscribe'];
const DELAY_MS = 20_000; // show after 20 seconds...
const MIN_MS = 6_000; // ...or after scrolling 60% of the page, but never before 6 seconds
const SCROLL = 0.6;
const DISMISS_DAYS = 14;

export function SubscribePopup() {
    const pathname = usePathname();
    const { ready, consent } = useConsent();
    const decided = ready && consent !== null; // never stack on top of the cookie banner
    const skip = SKIP.some((p) => pathname === p || pathname.startsWith(`${p}/`));
    const [open, setOpen] = useState(false);

    useEffect(() => {
        if (!decided || skip || popupSnoozedUntil() > Date.now()) return;

        const start = Date.now();
        let done = false;

        function cleanup() {
            clearTimeout(timer);
            window.removeEventListener('scroll', onScroll);
        }
        function show() {
            if (done) return;
            done = true;
            cleanup();
            setOpen(true);
        }
        function onScroll() {
            if (Date.now() - start < MIN_MS) return;
            const max = document.documentElement.scrollHeight - window.innerHeight;
            if (max > 0 && window.scrollY / max >= SCROLL) show();
        }

        const timer = setTimeout(show, DELAY_MS);
        window.addEventListener('scroll', onScroll, { passive: true });
        return cleanup;
    }, [decided, skip]);

    function onOpenChange(next: boolean) {
        setOpen(next);
        if (!next) snoozeSubscribePopup(DISMISS_DAYS);
    }

    return (
        <Dialog open={open && !skip} onOpenChange={onOpenChange}>
            <DialogContent className="overflow-hidden border border-white/10 bg-[#0B1626] p-0 text-white sm:max-w-md">
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -top-20 -right-16 h-56 w-56 rounded-full bg-[#D62839]/30 blur-3xl"
                />
                <div className="relative p-6 sm:p-8">
                    <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-semibold tracking-wide text-white/90 uppercase">
                        Weekly briefing
                    </span>
                    <DialogTitle className="mt-4 text-2xl leading-tight font-extrabold tracking-tight [font-family:var(--font-display)]">
                        The week in security, in one email
                    </DialogTitle>
                    <DialogDescription className="mt-2 text-sm leading-relaxed text-white/70">
                        Breaches, patches and analysis every Friday. Free, and you can unsubscribe any time.
                    </DialogDescription>

                    <div className="mt-5">
                        <NewsletterForm compact />
                    </div>

                    <button
                        type="button"
                        onClick={() => onOpenChange(false)}
                        className="mt-4 w-full text-center text-sm text-white/60 hover:text-white"
                    >
                        No thanks
                    </button>
                </div>
            </DialogContent>
        </Dialog>
    );
}
