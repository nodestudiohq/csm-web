'use server';

import { headers } from 'next/headers';
import { revalidatePath } from 'next/cache';
import { auth } from '@/lib/auth/auth';
import { getClientIp, logAudit } from '@/lib/audit';
import { prisma } from '@/lib/prisma';
import { MODE_KEY } from '@/lib/maintenance';
import type { ActionResult } from '@/lib/settings/schema';
import { requireRole } from '@/lib/auth/guards';
import z from 'zod';

async function adminActor() {
    const session = await requireRole(['ADMIN']);
    return { userId: Number(session.user.id), ip: getClientIp(await headers()) };
}

export async function setMaintenanceMode(enabled: boolean): Promise<ActionResult> {
    const session = await auth();
    if (!session?.user || session.user.role !== 'ADMIN') {
        return { ok: false, message: 'Only admins can change this.' };
    }
    if (typeof enabled !== 'boolean') return { ok: false, message: 'Invalid value.' };

    try {
        await prisma.setting.upsert({
            where: { key: MODE_KEY },
            create: { key: MODE_KEY, value: String(enabled) },
            update: { value: String(enabled) },
        });

        await logAudit({
            type: 'UPDATE',
            message: `Maintenance mode turned ${enabled ? 'ON' : 'OFF'}`,
            ip: getClientIp(await headers()),
            userId: Number(session.user.id),
        });
    } catch (err) {
        console.error('[maintenance]', err);
        return { ok: false, message: 'Could not save. Please try again.' };
    }

    revalidatePath('/admin/settings');
    return {
        ok: true,
        message: enabled
            ? 'Maintenance mode is on. Visitors now see the maintenance page.'
            : 'Maintenance mode is off. The site is live.',
    };
}

// ───────────── Maintenance ─────────────

export async function clearSiteCache(): Promise<ActionResult> {
    const { userId, ip } = await adminActor();
    revalidatePath('/', 'layout');
    await logAudit({ type: 'INFO', message: 'Site cache cleared', ip, userId });
    return { ok: true, message: 'Site cache cleared. Pages will rebuild on the next visit.' };
}

const retention = (min: number) => z.coerce.number().int().min(min).max(3650);

export async function pruneAnalytics(days: number): Promise<ActionResult> {
    const { userId, ip } = await adminActor();

    const parsed = retention(30).safeParse(days);
    if (!parsed.success) return { ok: false, message: 'Choose at least 30 days.' };

    try {
        const cutoff = new Date(Date.now() - parsed.data * 86_400_000);
        // Raw events only. The daily rollup tables are kept.
        const { count } = await prisma.visitor.deleteMany({ where: { createdAt: { lt: cutoff } } });

        await logAudit({
            type: 'DELETE',
            message: `Deleted ${count} page views older than ${parsed.data} days`,
            ip,
            userId,
        });
        return { ok: true, message: `Deleted ${count.toLocaleString()} page views older than ${parsed.data} days.` };
    } catch (error) {
        console.error('[settings] pruneAnalytics failed', error);
        return { ok: false, message: 'Could not delete page views. Please try again.' };
    }
}

export async function pruneAuditLogs(days: number): Promise<ActionResult> {
    const { userId, ip } = await adminActor();

    // Hard floor: don't let anyone wipe the recent security trail
    const parsed = retention(90).safeParse(days);
    if (!parsed.success) return { ok: false, message: 'Audit logs must be kept for at least 90 days.' };

    try {
        const cutoff = new Date(Date.now() - parsed.data * 86_400_000);
        const { count } = await prisma.audit.deleteMany({ where: { createdAt: { lt: cutoff } } });

        // Logged AFTER deleting, so this entry always survives
        await logAudit({
            type: 'DELETE',
            message: `Deleted ${count} audit logs older than ${parsed.data} days`,
            ip,
            userId,
        });
        return { ok: true, message: `Deleted ${count.toLocaleString()} audit logs older than ${parsed.data} days.` };
    } catch (error) {
        console.error('[settings] pruneAuditLogs failed', error);
        return { ok: false, message: 'Could not delete audit logs. Please try again.' };
    }
}
