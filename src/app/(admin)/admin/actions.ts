'use server';

import { headers } from 'next/headers';
import { auth, signOut } from '@/lib/auth/auth';
import { getClientIp, logAudit } from '@/lib/audit';

export async function logout() {
    const session = await auth();
    if (session?.user) {
        await logAudit({
            type: 'LOGOUT',
            message: 'Logout',
            ip: getClientIp(await headers()),
            userId: Number(session.user.id),
        });
    }
    await signOut({ redirectTo: '/auth/login?signedOut=1' });
}
