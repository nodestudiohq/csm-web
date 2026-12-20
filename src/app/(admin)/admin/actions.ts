'use server';

import { headers } from 'next/headers';
import { auth, signOut } from '@/lib/auth/auth';
import { getClientIp, logAudit } from '@/lib/audit';
import { connection } from 'next/server';
import { redirect } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import type { Range } from './range';
import { CommentStatus, PostStatus, PostType } from '@/generated/prisma/client';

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

export type Point = { day: string; views: number; visitors: number };
export type Ranked = { label: string; count: number };

const DAY = 86_400_000;
const num = (v: unknown) => Number(v ?? 0);

async function requireStaff() {
    const session = await auth();
    if (!session?.user) redirect('/login');
    // add your role check here if AUTHOR users must not see site-wide stats
}

export async function getDashboard(range: Range) {
    await connection();
    await requireStaff();

    const now = new Date();
    const todayStart = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
    const since = new Date(todayStart - (range - 1) * DAY);
    const prevSince = new Date(since.getTime() - range * DAY);
    const liveSince = new Date(now.getTime() - 30 * 60_000);

    const human = { isBot: false };
    const inRange = { ...human, createdAt: { gte: since } };

    const [
        postGroups,
        commentGroups,
        podcasts,
        users,
        categories,
        tags,
        media,
        dailyRaw,
        prevViews,
        live,
        topPages,
        countries,
        referrers,
        devices,
        browsers,
        recentPosts,
        pendingComments,
        activity,
    ] = await Promise.all([
        prisma.post.groupBy({ by: ['type', 'status'], _count: { _all: true } }),
        prisma.comment.groupBy({ by: ['status'], _count: { _all: true } }),
        prisma.podcast.count(),
        prisma.user.count(),
        prisma.category.count(),
        prisma.tag.count(),
        prisma.media.count(),

        // MySQL: one row per day. COUNT returns BigInt, converted below.
        prisma.$queryRaw<{ day: Date | string; views: bigint; visitors: bigint }[]>`
            SELECT DATE(created_at) AS day,
                   COUNT(*) AS views,
                   COUNT(DISTINCT visitor_hash) AS visitors
            FROM visitors
            WHERE is_bot = 0 AND created_at >= ${since}
            GROUP BY DATE(created_at)
            ORDER BY day`,

        prisma.visitor.count({ where: { ...human, createdAt: { gte: prevSince, lt: since } } }),

        prisma.visitor.findMany({
            where: { ...human, createdAt: { gte: liveSince } },
            distinct: ['visitorHash'],
            select: { visitorHash: true },
        }),

        prisma.visitor.groupBy({
            by: ['path'],
            where: inRange,
            _count: { _all: true },
            orderBy: { _count: { path: 'desc' } },
            take: 8,
        }),
        prisma.visitor.groupBy({
            by: ['country'],
            where: { ...inRange, country: { not: null } },
            _count: { _all: true },
            orderBy: { _count: { country: 'desc' } },
            take: 6,
        }),
        prisma.visitor.groupBy({
            by: ['referrerHost'],
            where: { ...inRange, referrerHost: { not: null } },
            _count: { _all: true },
            orderBy: { _count: { referrerHost: 'desc' } },
            take: 6,
        }),
        prisma.visitor.groupBy({
            by: ['device'],
            where: inRange,
            _count: { _all: true },
            orderBy: { _count: { device: 'desc' } },
        }),
        prisma.visitor.groupBy({
            by: ['browser'],
            where: { ...inRange, browser: { not: null } },
            _count: { _all: true },
            orderBy: { _count: { browser: 'desc' } },
            take: 5,
        }),

        prisma.post.findMany({
            where: { status: { not: PostStatus.DELETED } },
            orderBy: { updatedAt: 'desc' },
            take: 6,
            select: {
                id: true,
                title: true,
                type: true,
                status: true,
                updatedAt: true,
                owner: { select: { name: true } },
            },
        }),
        prisma.comment.findMany({
            where: { status: CommentStatus.PENDING },
            orderBy: { createdAt: 'desc' },
            take: 5,
            select: {
                id: true,
                authorName: true,
                content: true,
                createdAt: true,
                post: { select: { title: true } },
            },
        }),
        prisma.audit.findMany({
            orderBy: { createdAt: 'desc' },
            take: 8,
            select: { id: true, type: true, message: true, createdAt: true, user: { select: { name: true } } },
        }),
    ]);

    // ---- posts / comments ----
    const postCount = (type: PostType, status: PostStatus) =>
        postGroups.find((g) => g.type === type && g.status === status)?._count._all ?? 0;
    const commentCount = (s: CommentStatus) => commentGroups.find((g) => g.status === s)?._count._all ?? 0;

    // ---- daily series, with empty days filled in ----
    const byDay = new Map(
        dailyRaw.map((r) => [
            new Date(r.day).toISOString().slice(0, 10),
            { views: num(r.views), visitors: num(r.visitors) },
        ])
    );
    const series: Point[] = Array.from({ length: range }, (_, i) => {
        const day = new Date(todayStart - (range - 1 - i) * DAY).toISOString().slice(0, 10);
        return { day, views: byDay.get(day)?.views ?? 0, visitors: byDay.get(day)?.visitors ?? 0 };
    });

    const views = series.reduce((s, p) => s + p.views, 0);
    // The visitor hash rotates daily, so this is the sum of daily unique visitors
    const visitors = series.reduce((s, p) => s + p.visitors, 0);
    const today = series[series.length - 1];
    const change = prevViews === 0 ? (views > 0 ? null : 0) : Math.round(((views - prevViews) / prevViews) * 100);

    const ranked = (rows: { _count: { _all: number } }[], label: (i: number) => string | null): Ranked[] =>
        rows.flatMap((r, i) => {
            const l = label(i);
            return l ? [{ label: l, count: r._count._all }] : [];
        });

    return {
        range,
        stats: {
            publishedPosts: postCount('POST', 'PUBLISHED'),
            draftPosts: postCount('POST', 'DRAFT'),
            pages: postCount('PAGE', 'PUBLISHED') + postCount('PAGE', 'DRAFT'),
            pendingComments: commentCount('PENDING'),
            approvedComments: commentCount('APPROVED'),
            spamComments: commentCount('SPAM'),
            podcasts,
            users,
            categories,
            tags,
            media,
            views,
            visitors,
            todayViews: today.views,
            live: live.length,
            change,
        },
        series,
        topPages: ranked(topPages, (i) => topPages[i].path),
        countries: ranked(countries, (i) => countries[i].country),
        referrers: ranked(referrers, (i) => referrers[i].referrerHost),
        devices: ranked(devices, (i) => devices[i].device),
        browsers: ranked(browsers, (i) => browsers[i].browser),
        recentPosts,
        pendingComments,
        activity,
    };
}

export type Dashboard = Awaited<ReturnType<typeof getDashboard>>;
