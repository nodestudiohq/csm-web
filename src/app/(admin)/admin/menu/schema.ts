import { z } from 'zod';

// Where category and page links point on the public site. Change here if your routes differ.
export const categoryHref = (slug: string) => `/category/${slug}`;
export const pageHref = (slug: string) => `/${slug}`;

function isValidHref(value: string) {
    if (/\s/.test(value)) return false;
    if (value.startsWith('/')) return !value.startsWith('//'); // internal path, not protocol-relative
    try {
        return ['http:', 'https:', 'mailto:', 'tel:'].includes(new URL(value).protocol);
    } catch {
        return false;
    }
}

export const menuItemSchema = z.object({
    label: z.string().trim().min(1, 'Label is required').max(100, 'Maximum 100 characters'),
    href: z
        .string()
        .trim()
        .min(1, 'URL is required')
        .max(512, 'Maximum 512 characters')
        .refine(isValidHref, 'Use a path like /about or a full https:// URL'),
    parentId: z.number().int().positive().nullable(),
    openInNewTab: z.boolean(),
    isVisible: z.boolean(),
});

export type MenuItemInput = z.infer<typeof menuItemSchema>;

export type MenuItemRow = {
    id: number;
    label: string;
    href: string;
    openInNewTab: boolean;
    isVisible: boolean;
    sortOrder: number;
    parentId: number | null;
};

export type ActionResult =
    | { ok: true; message: string }
    | { ok: false; message: string; fieldErrors?: Record<string, string> };
