'use client';

import { useEffect } from 'react';

export default function HtmlLang() {
    useEffect(() => {
        if (location.hostname.startsWith('ja.')) {
            document.documentElement.lang = 'ja';
        }
    }, []);

    return null;
}
