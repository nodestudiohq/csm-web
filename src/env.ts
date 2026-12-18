import { z } from 'zod';

// This file reads secrets, so it must never end up in a client bundle.
if (typeof window !== 'undefined') {
    throw new Error('lib/env.ts must only be imported on the server.');
}

// --- helpers -----------------------------------------------------------------
// Clear messages: "X is required" when missing, a specific message otherwise.

const str = (name: string) =>
    z
        .string({ error: (iss) => (iss.input === undefined ? `${name} is required` : `${name} must be a string`) })
        .min(1, `${name} cannot be empty`);

// A URL with any trailing slash removed, so `${env.APP_URL}/path` is always safe.
const url = (name: string) =>
    z
        .url({ error: (iss) => (iss.input === undefined ? `${name} is required` : `${name} must be a valid URL`) })
        .transform((value) => value.replace(/\/+$/, ''));

// `S3_ENDPOINT=` (empty) in a .env file counts as "not set".
const emptyToUndefined = (value: unknown) => (value === '' ? undefined : value);

// --- schema ------------------------------------------------------------------

const envSchema = z
    .object({
        NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
        RETRY_TTL: z.coerce
            .number()
            .int()
            .positive()
            .default(15 * 60_000),
        // App
        APP_URL: url('APP_URL'),

        // Database
        DATABASE_URL: z.url({
            error: (iss) =>
                iss.input === undefined
                    ? 'DATABASE_URL is required'
                    : 'DATABASE_URL must be a valid connection URL (e.g. postgresql://user:pass@host:5432/db)',
        }),

        // Auth (Auth.js / NextAuth)
        AUTH_SECRET: str('AUTH_SECRET'),
        AUTH_URL: url('AUTH_URL'),
        // Accepts "true" / "false" (also 1/0, yes/no, on/off). z.coerce.boolean() would treat "false" as true.
        AUTH_TRUST_HOST: z.stringbool().default(true),

        // SMTP. SMTP_HOST is a hostname such as "smtp.gmail.com", not a URL.
        SMTP_HOST: str('SMTP_HOST'),
        SMTP_PORT: z.coerce
            .number({ error: 'SMTP_PORT must be a number' })
            .int('SMTP_PORT must be a whole number')
            .min(1, 'SMTP_PORT must be between 1 and 65535')
            .max(65535, 'SMTP_PORT must be between 1 and 65535')
            .default(587),
        SMTP_USER: str('SMTP_USER'),
        // May be empty for local mail catchers, but the variable must exist.
        SMTP_PASSWORD: z.string({ error: 'SMTP_PASSWORD is required (it can be empty)' }),
        // "me@example.com" or "Blog Studio <me@example.com>"
        MAIL_FROM: str('MAIL_FROM').regex(
            /^(?:[^<>@]+<[^<>\s@]+@[^<>\s@]+\.[^<>\s@]+>|[^<>\s@]+@[^<>\s@]+\.[^<>\s@]+)$/,
            'MAIL_FROM must look like "me@example.com" or "Name <me@example.com>"'
        ),

        // S3 (AWS, or any S3-compatible service such as R2, MinIO, Spaces)
        S3_REGION: str('S3_REGION'),
        S3_BUCKET: str('S3_BUCKET'),
        S3_ACCESS_KEY_ID: str('S3_ACCESS_KEY_ID'),
        S3_SECRET_ACCESS_KEY: str('S3_SECRET_ACCESS_KEY'),
        // Public base URL for uploaded files: your CDN, or https://<bucket>.s3.<region>.amazonaws.com
        S3_PUBLIC_URL: url('S3_PUBLIC_URL'),
        // Only for S3-compatible services. Leave unset for AWS.
        S3_ENDPOINT: z.preprocess(emptyToUndefined, url('S3_ENDPOINT')),
        // Mailchimp. The API key ends with the data center, e.g. "...-us21".
        MAILCHIMP_API_KEY: str('MAILCHIMP_API_KEY'),
        MAILCHIMP_LIST_ID: str('MAILCHIMP_LIST_ID'),
    })
    .superRefine((env, ctx) => {
        // Cross-field rules that a single field can't express.
        if (env.NODE_ENV === 'production' && env.AUTH_SECRET.length < 32) {
            ctx.addIssue({
                code: 'custom',
                path: ['AUTH_SECRET'],
                message: 'AUTH_SECRET must be at least 32 characters in production (try: openssl rand -base64 32)',
            });
        }
    });

export type Env = z.infer<typeof envSchema>;

// --- load --------------------------------------------------------------------

function loadEnv(): Env {
    // Escape hatch for CI / Docker builds that don't have real secrets,
    // e.g. SKIP_ENV_VALIDATION=1 next build. Never set this at runtime.
    if (process.env.SKIP_ENV_VALIDATION) return process.env as unknown as Env;

    const result = envSchema.safeParse(process.env);
    if (!result.success) {
        console.error(`\nInvalid environment variables:\n${z.prettifyError(result.error)}\n`);
        throw new Error('Invalid environment variables. See the list above.');
    }
    return result.data;
}

export const env = loadEnv();
