'use client';

import { useEffect, useRef } from 'react';

// srcDoc + sandbox: the email's CSS cannot touch the site, and scripts and forms are blocked.
// allow-same-origin WITHOUT allow-scripts is safe, and lets us measure the height below.
export function NewsletterFrame({ html, title }: { html: string; title: string }) {
    const ref = useRef<HTMLIFrameElement>(null);

    function fit() {
        const f = ref.current;
        const d = f?.contentDocument;
        if (!f || !d) return;
        f.style.height = '0px'; // collapse first, so the height can also shrink on resize
        f.style.height = `${d.documentElement.scrollHeight}px`;
    }

    useEffect(() => {
        window.addEventListener('resize', fit);
        return () => window.removeEventListener('resize', fit);
    }, []);

    return (
        <iframe
            ref={ref}
            title={title}
            srcDoc={html}
            sandbox="allow-same-origin allow-popups allow-popups-to-escape-sandbox"
            onLoad={fit}
            className="block h-150 w-full border-0 bg-white"
        />
    );
}
