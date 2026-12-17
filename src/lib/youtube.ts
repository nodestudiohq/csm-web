const ID = /^[\w-]{11}$/;

// Accepts watch, youtu.be, embed, shorts and live URLs, or a bare 11-character ID
export function parseYoutubeId(input: string): string | null {
    const raw = input.trim();
    if (ID.test(raw)) return raw;

    let url: URL;
    try {
        url = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`);
    } catch {
        return null;
    }

    const host = url.hostname.replace(/^(www\.|m\.|music\.)/, '');
    let id: string | null = null;

    if (host === 'youtu.be') {
        id = url.pathname.split('/')[1] ?? null;
    } else if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
        if (url.pathname === '/watch') {
            id = url.searchParams.get('v');
        } else {
            const [, kind, vid] = url.pathname.split('/');
            if (['embed', 'shorts', 'live', 'v'].includes(kind)) id = vid ?? null;
        }
    }

    return id && ID.test(id) ? id : null;
}

export const youtubeThumb = (id: string, size: 'hqdefault' | 'maxresdefault' | 'mqdefault' = 'hqdefault') =>
    `https://img.youtube.com/vi/${id}/${size}.jpg`;

// nocookie avoids YouTube tracking cookies until the visitor presses play
export const youtubeEmbed = (id: string) => `https://www.youtube-nocookie.com/embed/${id}`;

export const youtubeWatch = (id: string) => `https://www.youtube.com/watch?v=${id}`;
