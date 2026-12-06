export const PAGE_SIZE = 24;
export const isImage = (mime: string) => mime.startsWith('image/');

export function formatBytes(bytes: number) {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export type MediaItem = {
    id: number;
    fileName: string;
    url: string;
    mimeType: string;
    size: number;
    width: number | null;
    height: number | null;
    alt: string | null; // empty for GIF/PDF and files uploaded before sizes existed
    thumbUrl: string | null; // smallest suitable image for lists
    createdAt: string | Date; // ISO
};

export type MediaFilter = 'all' | 'image' | 'document';

export type UploadUrlResult =
    | { ok: true; url: string; fields: Record<string, string>; key: string }
    | { ok: false; message: string };

export type MediaResult = { ok: boolean; message: string };

/// NEW ///

export const IMAGE_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/gif']);
export const PDF_MIME_TYPES = new Set(['application/pdf']);
export const ALLOWED_MEDIA_TYPES = new Set([...IMAGE_MIME_TYPES, ...PDF_MIME_TYPES]);

export const IMAGE_MASTER_MAX_WIDTH = 1536;
export const IMAGE_MASTER_MAX_HEIGHT = 1536;

export const THUMBNAIL_WIDTH = 150;
export const THUMBNAIL_HEIGHT = 150;

export const MASTER_QUALITY = 82;
export const THUMBNAIL_QUALITY = 80;

export const MEDIA_TMP_PREFIX = 'tmp/';
export const MEDIA_PREFIX = 'media/';

export const MAX_FILE_SIZE = 10 * 1024 * 1024;
