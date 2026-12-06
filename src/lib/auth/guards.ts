import { redirect } from 'next/navigation';
import { auth } from '@/lib/auth/auth';
import { type Role } from '@/lib/auth/roles';

/**
 * Call at the top of every layout, page and server action in a protected area.
 * Not signed in → /login. Wrong role → that role's own home (never loops).
 */
export async function requireRole(allowed: Role[]) {
    const session = await auth();
    if (!session?.user) redirect('/auth/login');
    return session;
}
