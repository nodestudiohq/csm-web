import 'server-only';
import { prisma } from '@/lib/prisma';

export const MODE_KEY = 'maintenance_mode'; // "true" | "false"
export const MESSAGE_KEY = 'maintenance_message';

export type Maintenance = { on: boolean; message: string };

// Always hits the DB (used by the admin page, so it shows the real value)
export async function readMaintenance(): Promise<Maintenance> {
    const rows = await prisma.setting.findMany({ where: { key: { in: [MODE_KEY, MESSAGE_KEY] } } });
    const map = new Map(rows.map((r) => [r.key, r.value]));
    return { on: map.get(MODE_KEY) === 'true', message: map.get(MESSAGE_KEY) ?? '' };
}

// Used by proxy.ts on every request, so it is cached for a few seconds
const TTL_MS = 5_000;
let cached: { data: Maintenance; at: number } | null = null;

export async function getMaintenance(): Promise<Maintenance> {
    const now = Date.now();
    if (cached && now - cached.at < TTL_MS) return cached.data;

    let data: Maintenance;
    try {
        data = await readMaintenance();
    } catch (err) {
        console.error('[maintenance]', err);
        // if the DB is down, keep the last known state (default: site stays up)
        data = cached?.data ?? { on: false, message: '' };
    }
    cached = { data, at: now };
    return data;
}
