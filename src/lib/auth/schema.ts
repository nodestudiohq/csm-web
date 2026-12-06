import { email, z } from 'zod';

// Login only checks presence/shape. Password strength rules belong at
// account creation, never at login.
export const loginSchema = z.object({
    email: z
        .string()
        .trim()
        .toLowerCase()
        .min(1, 'Email is required')
        .max(255)
        .pipe(z.email('Enter a valid email address')),
    password: z.string().min(6, 'Password is required').max(72, 'Password is too long'), // bcrypt only uses the first 72 bytes
});

export type LoginInput = z.infer<typeof loginSchema>;

export const forgotPasswordSchema = z.object({
    email: z.string().trim().toLowerCase().pipe(z.email('Enter a valid email address')),
});

export const resetPasswordSchema = z
    .object({
        token: z.string().min(20, 'This reset link is invalid.'),
        password: z.string().min(6, 'Use at least 6 characters.').max(72, 'Use 72 characters or fewer.'),
        confirmPassword: z.string(),
    })
    .refine((d) => d.password === d.confirmPassword, {
        path: ['confirmPassword'],
        message: 'Passwords do not match.',
    });
