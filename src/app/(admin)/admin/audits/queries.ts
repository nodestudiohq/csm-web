import 'server-only';
import { connection } from 'next/server';
import { redirect } from 'next/navigation';
import { auth } from '@/lib/auth/auth';
import { prisma } from '@/lib/prisma';
import { AuditType, Prisma } from '@/generated/prisma/client';

export const AUDIT_PAGE_SIZE = 25;
export const AUDIT_TYPES = Object.values(AuditType) as AuditType[];
export type TypeFilter = AuditType | 'ALL';

export const parseType = (raw?: string): TypeFilter =>
    (AUDIT_TYPES as string[]).includes(raw ?? '') ? (raw as AuditType) : 'ALL';

export async function listAudits({ type, q, page }: { type: TypeFilter; q?: string; page: number }) {
    await connection();

    const session = await auth();
    if (!session?.user) redirect('/login');
    if (session.user.role !== 'ADMIN') redirect('/admin');

    // MySQL: LIKE is case-insensitive with the default collation, so no `mode` option
    const where: Prisma.AuditWhereInput = {
        ...(type !== 'ALL' && { type }),
        ...(q && {
            OR: [{ message: { contains: q } }, { ip: { contains: q } }, { user: { name: { contains: q } } }],
        }),
    };

    const [total, items] = await prisma.$transaction([
        prisma.audit.count({ where }),
        prisma.audit.findMany({
            where,
            orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
            skip: (page - 1) * AUDIT_PAGE_SIZE,
            take: AUDIT_PAGE_SIZE,
            select: {
                id: true,
                type: true,
                message: true,
                ip: true,
                createdAt: true,
                user: { select: { name: true, email: true } },
            },
        }),
    ]);

    return { items, total, page, totalPages: Math.max(1, Math.ceil(total / AUDIT_PAGE_SIZE)) };
}
