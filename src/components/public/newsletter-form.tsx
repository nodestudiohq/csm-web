'use client';

import { useActionState, useEffect, useId } from 'react';
import { ArrowRight, Check, Loader2, Mail, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { subscribe, type SubscribeState } from '@/app/(public)/subscribe/actions';
import { snoozeSubscribePopup } from '@/lib/subscribe-popup';

const inputBase =
    'border-white/20 bg-white/10 text-white placeholder:text-white/50 focus-visible:border-white/40 focus-visible:ring-white/30 dark:bg-white/10';

export function NewsletterForm({ compact = false }: { compact?: boolean }) {
    const [state, formAction, pending] = useActionState<SubscribeState, FormData>(subscribe, {});

    useEffect(() => {
        if (state.ok) snoozeSubscribePopup(365);
    }, [state.ok]);

    const uid = useId(); // unique ids, so the band and the sidebar widget can be on the same page
    const emailId = `${uid}-email`;
    const errorId = `${uid}-error`;

    const card = compact ? '' : 'rounded-2xl border border-white/15 bg-white/6 p-6 shadow-2xl backdrop-blur-sm sm:p-8';

    if (state.ok) {
        return (
            <div role="status" aria-live="polite" className={`${card} flex flex-col items-start gap-3`}>
                <span className="grid h-10 w-10 place-items-center rounded-full bg-[#1F7A70]/80">
                    <Check className="h-5 w-5" aria-hidden="true" />
                </span>
                <h3 className="text-lg font-bold [font-family:var(--font-display)]">Check your inbox</h3>
                <p className="text-sm text-white/75">
                    {state.email ? (
                        <>
                            If <span className="font-semibold text-white">{state.email}</span> isn’t subscribed yet,
                            we’ve sent a confirmation link to it.
                        </>
                    ) : (
                        'We’ve sent a confirmation link to your email.'
                    )}{' '}
                    Check spam if you don’t see it.
                </p>
            </div>
        );
    }

    return (
        <form action={formAction} className={card}>
            {!compact && (
                <>
                    <h3 className="text-lg font-bold [font-family:var(--font-display)]">Get the Friday briefing</h3>
                    <p className="mt-1 text-sm text-white/65">Free. One email a week. No spam.</p>
                </>
            )}

            <div className={compact ? 'space-y-3' : 'mt-5 space-y-3'}>
                <label htmlFor={emailId} className="sr-only">
                    Email address
                </label>
                <div className="relative">
                    <Mail
                        className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-white/50"
                        aria-hidden="true"
                    />
                    <Input
                        id={emailId}
                        name="email"
                        type="email"
                        required
                        maxLength={254}
                        autoComplete="email"
                        defaultValue={state.email}
                        placeholder="you@company.com"
                        aria-invalid={state.error ? true : undefined}
                        aria-describedby={state.error ? errorId : undefined}
                        className={`pl-11 ${compact ? 'h-11 rounded-lg' : 'h-12 rounded-xl'} ${inputBase}`}
                    />
                </div>

                {/* honeypot */}
                <input
                    type="text"
                    name="company"
                    tabIndex={-1}
                    autoComplete="off"
                    aria-hidden="true"
                    className="absolute left-[-9999px] h-0 w-0 opacity-0"
                />

                {state.error && (
                    <p id={errorId} role="alert" className="text-sm text-red-300">
                        {state.error}
                    </p>
                )}

                <Button
                    type="submit"
                    size="lg"
                    disabled={pending}
                    className={`cm-btn-brand group w-full ${compact ? 'h-11 rounded-lg' : 'h-12 rounded-xl text-base'}`}
                >
                    {pending ? (
                        <>
                            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                            Subscribing…
                        </>
                    ) : (
                        <>
                            Subscribe
                            <ArrowRight
                                className="ml-1 h-4 w-4 transition-transform group-hover:translate-x-0.5"
                                aria-hidden="true"
                            />
                        </>
                    )}
                </Button>
            </div>

            {!compact && (
                <p className="mt-4 flex items-center gap-2 text-xs text-white/55">
                    <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                    We never share your email. Unsubscribe in one click.
                </p>
            )}
        </form>
    );
}
