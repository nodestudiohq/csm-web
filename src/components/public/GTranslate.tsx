'use client';

import { useEffect } from 'react';

export default function JaTranslate() {
    useEffect(() => {
        if (!location.hostname.startsWith('ja.')) return;

        // wait briefly so the rest of the page can hydrate
        const timer = setTimeout(() => {
            if (document.getElementById('gt-client')) return;
            document.cookie = 'googtrans=/en/ja; path=/';
            (window as any).gtranslateSettings = {
                default_language: 'en',
                languages: ['en', 'ja'],
                wrapper_selector: '.gtranslate_wrapper',
            };
            const s = document.createElement('script');
            s.id = 'gt-client';
            s.src = 'https://cdn.gtranslate.net/widgets/latest/float.js';
            document.body.appendChild(s);
            const root = document.getElementById('gt-content');
            root?.classList.remove('notranslate');
            root?.removeAttribute('translate');
        }, 10000);

        return () => clearTimeout(timer);
    }, []);

    return <div className="gtranslate_wrapper" style={{ display: 'none' }} />;
}
