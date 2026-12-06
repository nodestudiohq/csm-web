import { auth } from '@/lib/auth/auth';

// Runs the `authorized` callback from auth.config.ts
export default auth;

export const config = {
    matcher: ['/admin/:path*', '/login'],
};
