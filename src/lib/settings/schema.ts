import { z } from 'zod';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const settingsSchema = z.object({
    siteTitle: z.string().trim().min(1, 'Site title is required').max(100, 'Max 100 characters'),
    siteTagline: z.string().trim().max(160, 'Max 160 characters'),
    contactEmail: z
        .string()
        .trim()
        .max(255)
        .refine((v) => v === '' || EMAIL.test(v), 'Enter a valid email address'),
    postsPerPage: z.coerce
        .number({ message: 'Enter a number' })
        .int('Must be a whole number')
        .min(1, 'Minimum is 1')
        .max(50, 'Maximum is 50'),
    allowComments: z.boolean(),
    moderateComments: z.boolean(),
    maintenanceMode: z.boolean(),
    defaultMetaTitle: z.string().trim().max(60, 'Max 60 characters'),
    defaultMetaDescription: z.string().trim().max(160, 'Max 160 characters'),
});

export type SettingsValues = z.output<typeof settingsSchema>;
/** The form keeps the number field as text so it can be cleared while typing. */
export type SettingsFormValues = Omit<SettingsValues, 'postsPerPage'> & { postsPerPage: string };

// Column `key` in the `settings` table for each field
export const SETTING_KEYS = {
    siteTitle: 'site_title',
    siteTagline: 'site_tagline',
    contactEmail: 'contact_email',
    postsPerPage: 'posts_per_page',
    allowComments: 'allow_comments',
    moderateComments: 'moderate_comments',
    defaultMetaTitle: 'default_meta_title',
    defaultMetaDescription: 'default_meta_description',
    maintenanceMode: 'maintenance_mode',
} as const satisfies Record<keyof SettingsValues, string>;

export const SETTING_DEFAULTS: SettingsValues = {
    siteTitle: 'My Blog',
    siteTagline: '',
    contactEmail: '',
    postsPerPage: 10,
    allowComments: true,
    moderateComments: true,
    maintenanceMode: false,
    defaultMetaTitle: '',
    defaultMetaDescription: '',
};

export function toRows(values: SettingsValues) {
    return (Object.keys(SETTING_KEYS) as (keyof SettingsValues)[]).map((field) => ({
        key: SETTING_KEYS[field],
        value: String(values[field]),
    }));
}

/** Missing or corrupt rows fall back to defaults, so the site never breaks. */
export function fromRows(rows: { key: string; value: string }[]): SettingsValues {
    const map = new Map(rows.map((r) => [r.key, r.value]));
    const d = SETTING_DEFAULTS;

    const str = (f: 'siteTitle' | 'siteTagline' | 'contactEmail' | 'defaultMetaTitle' | 'defaultMetaDescription') =>
        map.get(SETTING_KEYS[f]) ?? d[f];
    const bool = (f: 'allowComments' | 'moderateComments' | 'maintenanceMode') => {
        const raw = map.get(SETTING_KEYS[f]);
        return raw === undefined ? d[f] : raw === 'true';
    };
    const perPage = Number(map.get(SETTING_KEYS.postsPerPage));

    return {
        siteTitle: str('siteTitle'),
        siteTagline: str('siteTagline'),
        contactEmail: str('contactEmail'),
        postsPerPage: Number.isInteger(perPage) && perPage >= 1 && perPage <= 50 ? perPage : d.postsPerPage,
        allowComments: bool('allowComments'),
        moderateComments: bool('moderateComments'),
        maintenanceMode: bool('maintenanceMode'),
        defaultMetaTitle: str('defaultMetaTitle'),
        defaultMetaDescription: str('defaultMetaDescription'),
    };
}

// Results returned by server actions
export type ActionResult = { ok: boolean; message: string };

export type SaveResult =
    | { ok: true; message: string; values: SettingsValues }
    | { ok: false; message: string; fieldErrors?: Record<string, string> };
