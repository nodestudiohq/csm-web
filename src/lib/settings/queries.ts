import { cache } from 'react';
import { prisma } from '@/lib/prisma';
import { fromRows, type SettingsValues } from './schema';

/** One DB read per request, however many components call it. */
export const getSettings = cache(async (): Promise<SettingsValues> => {
    const rows = await prisma.setting.findMany();
    return fromRows(rows);
});
