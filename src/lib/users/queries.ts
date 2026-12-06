import type { Prisma } from '@/generated/prisma/client';
import { prisma } from '@/lib/prisma';
import { PAGE_SIZE, type UserOption, type UserRole, type UserRow } from './schema';

export async function getUsersPage({ q, role, page }: { q: string; role?: UserRole; page: number }) {
    const where: Prisma.UserWhereInput = {
        ...(q ? { OR: [{ name: { contains: q } }, { email: { contains: q } }] } : {}),
        ...(role ? { role } : {}),
    };

    const [rows, total] = await Promise.all([
        prisma.user.findMany({
            where,
            orderBy: { createdAt: 'desc' },
            skip: (page - 1) * PAGE_SIZE,
            take: PAGE_SIZE,
            select: {
                id: true,
                name: true,
                email: true,
                role: true,
                bio: true,
                photo: true,
                lockedUntil: true,
                lastLogin: true,
                createdAt: true,
                _count: { select: { posts: true } },
            },
        }),
        prisma.user.count({ where }),
    ]);

    const now = new Date();
    const users: UserRow[] = rows.map((u) => ({
        id: u.id,
        name: u.name,
        email: u.email,
        role: u.role,
        bio: u.bio,
        photo: u.photo?.thumbUrl ?? null,
        status: u.lockedUntil && u.lockedUntil > now ? 'locked' : 'active',
        lastLogin: u.lastLogin?.toISOString() ?? null,
        createdAt: u.createdAt.toISOString(),
        postCount: u._count.posts,
    }));

    return { users, total };
}

export async function getUserOptions(): Promise<UserOption[]> {
    return prisma.user.findMany({
        orderBy: { name: 'asc' },
        take: 500,
        select: { id: true, name: true, email: true },
    });
}
