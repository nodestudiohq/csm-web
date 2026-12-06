import { prisma } from '@/lib/prisma';

type AuditInput = {
    type: 'LOGIN' | 'LOGOUT' | 'CREATE' | 'UPDATE' | 'DELETE' | 'INFO';
    message: string;
    ip: string;
    userId?: number;
};

/** Never lets an audit failure break the request it is logging. */
export async function logAudit({ type, message, ip, userId }: AuditInput) {
    try {
        await prisma.audit.create({
            data: { type, message, ip: ip.slice(0, 64), userId },
        });
    } catch (error) {
        console.error('[audit] failed to write log', error);
    }
}

/**
 * Only trust x-forwarded-for when your own proxy/CDN sets it
 * (Vercel, Cloudflare, nginx). Otherwise clients can spoof it.
 */
export function getClientIp(headers: Headers) {
    return headers.get('x-forwarded-for')?.split(',')[0]?.trim() || headers.get('x-real-ip') || 'unknown';
}
