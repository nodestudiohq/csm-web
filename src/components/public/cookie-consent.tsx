'use client';

import { useEffect, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { Cookie } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { OPEN_EVENT, openConsentSettings, setConsent, useConsent, type Consent } from '@/lib/consent';

function Row({
    id,
    title,
    text,
    checked,
    onChange,
    locked,
}: {
    id: string;
    title: string;
    text: string;
    checked: boolean;
    onChange?: (v: boolean) => void;
    locked?: boolean;
}) {
    return (
        <div className="flex items-start justify-between gap-4 rounded-lg border p-4">
            <div className="space-y-1">
                <Label htmlFor={id}>{title}</Label>
                <p className="text-xs leading-relaxed text-muted-foreground">{text}</p>
            </div>
            <Switch id={id} checked={checked} disabled={locked} onCheckedChange={onChange} />
        </div>
    );
}

function Choices({ initial, onDone }: { initial: Consent | null; onDone: () => void }) {
    const [preferences, setPreferences] = useState(initial?.preferences ?? false);
    const [media, setMedia] = useState(initial?.media ?? false);

    return (
        <div className="space-y-4">
            <Row
                id="ck-essential"
                title="Essential"
                text="Needed for the site to work: your cookie choice, staff sign-in, your light or dark theme and security."
                checked
                locked
            />
            <Row
                id="ck-prefs"
                title="Preferences"
                text="Remembers your name, email and website in this browser, so you don't retype them when commenting."
                checked={preferences}
                onChange={setPreferences}
            />
            <Row
                id="ck-media"
                title="Embedded media"
                text="Loads YouTube and Anchor players. These companies may set their own cookies and receive your IP address."
                checked={media}
                onChange={setMedia}
            />
            <div className="flex flex-wrap justify-end gap-2">
                <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                        setConsent({ preferences: false, media: false });
                        onDone();
                    }}
                >
                    Reject non-essential
                </Button>
                <Button
                    type="button"
                    onClick={() => {
                        setConsent({ preferences, media });
                        onDone();
                    }}
                >
                    Save choices
                </Button>
            </div>
        </div>
    );
}

export function CookieConsent() {
    const { ready, consent } = useConsent();
    const [customOpen, setCustomOpen] = useState(false);

    // the footer's "Cookie settings" link opens the same dialog
    useEffect(() => {
        const open = () => setCustomOpen(true);
        window.addEventListener(OPEN_EVENT, open);
        return () => window.removeEventListener(OPEN_EVENT, open);
    }, []);

    const showBanner = ready && !consent && !customOpen;

    return (
        <>
            {showBanner && (
                <div
                    role="region"
                    aria-label="Cookie consent"
                    className="fixed inset-x-3 bottom-3 z-60 sm:right-auto sm:bottom-4 sm:left-4 sm:max-w-md"
                >
                    <div className="rounded-2xl border border-white/10 bg-[#0B1626] p-5 text-white shadow-2xl">
                        <div className="flex items-start gap-3">
                            <Cookie className="mt-0.5 h-5 w-5 shrink-0 text-[#E9A800]" aria-hidden="true" />
                            <div>
                                <p className="font-semibold">Your privacy choices</p>
                                <p className="mt-1 text-sm leading-relaxed text-white/70">
                                    We use essential storage to run the site. With your permission we also remember your
                                    comment details and load embedded players from YouTube and Anchor, which may set
                                    their own cookies.{' '}
                                    <Link href="/privacy-policy" className="underline hover:text-white">
                                        Privacy policy
                                    </Link>
                                </p>
                            </div>
                        </div>

                        {/* Accept and reject carry the same weight on purpose */}
                        <div className="mt-4 grid grid-cols-2 gap-2">
                            <Button
                                type="button"
                                className="cm-btn-brand"
                                onClick={() => setConsent({ preferences: true, media: true })}
                            >
                                Accept all
                            </Button>
                            <Button
                                type="button"
                                variant="outline"
                                className="border-white/25 bg-transparent text-white hover:bg-white/10 hover:text-white"
                                onClick={() => setConsent({ preferences: false, media: false })}
                            >
                                Reject non-essential
                            </Button>
                            <button
                                type="button"
                                onClick={() => setCustomOpen(true)}
                                className="col-span-2 py-1 text-center text-sm text-white/70 underline hover:text-white"
                            >
                                Customize
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <Dialog open={customOpen} onOpenChange={setCustomOpen}>
                <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
                    <DialogHeader>
                        <DialogTitle>Cookie settings</DialogTitle>
                        <DialogDescription>Choose what the site may store in your browser.</DialogDescription>
                    </DialogHeader>
                    {/* mounted only while open, so it always starts from the saved choice */}
                    {customOpen && <Choices initial={consent} onDone={() => setCustomOpen(false)} />}
                </DialogContent>
            </Dialog>
        </>
    );
}

export function CookieSettingsButton({ className, children }: { className?: string; children: ReactNode }) {
    return (
        <button type="button" onClick={openConsentSettings} className={className}>
            {children}
        </button>
    );
}
