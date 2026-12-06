'use server';

import { headers } from 'next/headers';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { requireRole } from '@/lib/auth/guards';
import { getClientIp, logAudit } from '@/lib/audit';
import { getSettings } from '@/lib/settings/queries';
import { settingsSchema, toRows, type ActionResult, type SaveResult, type SettingsValues } from '@/lib/settings/schema';

// Server actions are public HTTP endpoints. Re-check the role in EVERY one,
// even though the page already did.
async function adminActor() {
    const session = await requireRole(['ADMIN']);
    return { userId: Number(session.user.id), ip: getClientIp(await headers()) };
}

// ───────────── Save settings ─────────────

export async function updateSettings(input: unknown): Promise<SaveResult> {
    const { userId, ip } = await adminActor();

    const parsed = settingsSchema.safeParse(input);
    if (!parsed.success) {
        const fieldErrors: Record<string, string> = {};
        for (const issue of parsed.error.issues) {
            const field = String(issue.path[0] ?? '');
            if (field && !fieldErrors[field]) fieldErrors[field] = issue.message;
        }
        return { ok: false, message: 'Please fix the highlighted fields.', fieldErrors };
    }

    const next = parsed.data;
    const previous = await getSettings();
    const changed = (Object.keys(next) as (keyof SettingsValues)[]).filter(
        (k) => String(next[k]) !== String(previous[k])
    );

    if (changed.length === 0) return { ok: true, message: 'No changes to save.', values: next };

    try {
        // All-or-nothing: never leave settings half-updated
        await prisma.$transaction(
            toRows(next).map(({ key, value }) =>
                prisma.setting.upsert({ where: { key }, create: { key, value }, update: { value } })
            )
        );
    } catch (error) {
        console.error('[settings] save failed', error);
        return { ok: false, message: 'Could not save settings. Please try again.' };
    }

    await logAudit({ type: 'UPDATE', message: `Settings updated: ${changed.join(', ')}`, ip, userId });
    revalidatePath('/', 'layout'); // refresh public pages that show these values

    return { ok: true, message: 'Settings saved.', values: next };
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
        const { count } = await prisma.postView.deleteMany({ where: { createdAt: { lt: cutoff } } });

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
