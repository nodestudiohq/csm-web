'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';

const LANGS = [
    { label: 'English', origin: 'https://cybersecurity-magazine.com', lang: 'en' },
    { label: '日本語', origin: 'https://ja.cybersecurity-magazine.com', lang: 'ja' },
];

// The strip and the footer stay dark in both themes, like a masthead.
export default function ThreatStrip() {
    const path = usePathname();
    const [current, setCurrent] = useState('en');

    useEffect(() => {
        setCurrent(window.location.hostname.startsWith('ja.') ? 'ja' : 'en');
    }, []);

    return (
        <div className="bg-[#0B1626] text-[13px] text-[#B7C4D6]">
            <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-2 sm:px-6">
                <p className="flex items-center gap-2">
                    <span className="relative flex h-2 w-2">
                        <span className="absolute inline-flex h-full w-full rounded-full bg-[#E9A800] opacity-70 motion-safe:animate-ping" />
                        <span className="relative inline-flex h-2 w-2 rounded-full bg-[#E9A800]" />
                    </span>
                    <span translate="no">
                        Languages:{' '}
                        <strong className="notranslate font-semibold text-white" translate="no">
                            {current == 'ja' ? '日本語' : 'English'}
                        </strong>
                    </span>
                </p>
                <nav aria-label="Language" className="notranslate flex items-center gap-1" translate="no">
                    {LANGS.map((l) => (
                        <a
                            key={l.lang}
                            data-lang={l.lang}
                            href={`${l.origin}${path}`}
                            hrefLang={l.lang}
                            lang={l.lang}
                            translate="no"
                            aria-current={l.lang === current ? 'true' : undefined}
                            className={`notranslate rounded px-2 py-0.5 transition-colors hover:text-white focus-visible:outline focus-visible:outline-white ${
                                l.lang === current ? 'bg-white/10 font-semibold text-white' : ''
                            }`}
                        >
                            {l.label}
                        </a>
                    ))}
                </nav>
            </div>
        </div>
    );
}
