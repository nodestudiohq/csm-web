import { z } from 'zod';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const ROLES = ['ADMIN', 'EDITOR', 'AUTHOR'] as const;
export type UserRole = (typeof ROLES)[number];

export const ROLE_LABEL: Record<UserRole, string> = { ADMIN: 'Admin', EDITOR: 'Editor', AUTHOR: 'Author' };
export const ROLE_HINT: Record<UserRole, string> = {
    ADMIN: 'Full access, including users and settings.',
    EDITOR: 'Manages all posts, categories, tags, comments and media.',
    AUTHOR: 'Writes and manages only their own posts and media.',
};

export const PAGE_SIZE = 20;

// ── Profile photo ──
export const AVATAR_TYPES = {
    'image/jpeg': 'jpg',
    'image/png': 'png',
    'image/webp': 'webp',
    'image/avif': 'avif',
} as const;
export const AVATAR_MAX_SIZE = 5 * 1024 * 1024; // 5 MB
export const AVATAR_ACCEPT = Object.keys(AVATAR_TYPES).join(',');
export const isAvatarMime = (mime: string): mime is keyof typeof AVATAR_TYPES =>
    Object.prototype.hasOwnProperty.call(AVATAR_TYPES, mime);

// Storage key of a photo the browser has uploaded but the server hasn't processed yet
export const avatarKeySchema = z.string().regex(/^tmp\/avatars\/\d+\/[0-9a-f-]{36}\.(jpg|png|webp|avif)$/);

// bcrypt only uses the first 72 bytes, so longer passwords add nothing
export const passwordSchema = z
    .string()
    .nullish()
    // Treat empty / null as "not set"
    .transform((value) => (value ? value : undefined))
    // Only validate when a password was actually provided
    .pipe(z.string().min(8, 'Use at least 8 characters').max(72, 'Use at most 72 characters').optional());

export const userSchema = z.object({
    name: z.string().trim().min(1, 'Name is required').max(64, 'Max 64 characters'),
    // email: z.string().trim().toLowerCase().regex(EMAIL, 'Enter a valid email address').optional().nullable(),
    // .min(0, 'Email is not required')
    // .max(255, 'Max 255 characters')
    // .regex(EMAIL, 'Enter a valid email address'),
    email: z
        .string()
        .trim()
        .toLowerCase()
        .refine((value) => value === '' || EMAIL.test(value), 'Enter a valid email address')
        .nullable()
        .optional(),
    role: z.enum(ROLES),
    bio: z.string().trim().max(1000, 'Max 1000 characters'),
});

export const createUserSchema = userSchema.extend({ password: passwordSchema });
export const resetPasswordSchema = z.object({ password: passwordSchema });

export type UserStatus = 'active' | 'locked';

export type UserRow = {
    id: number;
    name: string;
    email: string | null;
    role: UserRole;
    bio: string | null;
    photo: string | null;
    status: UserStatus;
    lastLogin: string | null; // ISO
    createdAt: string; // ISO
    postCount: number;
};

/** Lightweight list used to pick who inherits posts when a user is deleted. */
export type UserOption = { id: number; name: string; email: string | null };

export type UserResult =
    | { ok: true; message: string }
    | { ok: false; message: string; fieldErrors?: Record<string, string> };

/** Random password without look-alike characters (no 0/O, 1/l/I). */
export function generatePassword(length = 16) {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
    const bytes = new Uint32Array(length);
    crypto.getRandomValues(bytes);
    return Array.from(bytes, (b) => chars[b % chars.length]).join('');
}
