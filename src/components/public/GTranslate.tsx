'use client';

import { useEffect } from 'react';

export default function GTranslate() {
    useEffect(() => {
        if (document.getElementById('gtranslate-script')) return;

        const wrapper = document.createElement('div');
        wrapper.className = 'gtranslate_wrapper';
        document.body.appendChild(wrapper);

        (window as any).gtranslateSettings = {
            default_language: 'en',
            native_language_names: true,
            detect_browser_language: true,
            url_structure: 'sub_domain',
            languages: ['en', 'ja'],
            wrapper_selector: '.gtranslate_wrapper',
        };

        const script = document.createElement('script');
        script.id = 'gtranslate-script';
        script.src = 'https://cdn.gtranslate.net/widgets/latest/float.js';
        script.async = true;
        document.body.appendChild(script);
    }, []);

    return null;
}
