import { Suspense } from 'react';
import Link from 'next/link';
import { io } from 'next/cache';
import { Edit, ExternalLink, Plus, Star } from 'lucide-react';

import { prisma } from '@/lib/prisma';
import { Prisma, PostStatus, PostType } from '@/generated/prisma/client';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

import { PostsFilters } from './post-filters';
import { PostsPagination } from './post-pagination';
import { auth } from '@/lib/auth/auth';

const PAGE_SIZE = 30;

type SearchParams = Promise<{
    page?: string;
    q?: string;
    status?: string;
    type?: string;
}>;

function parseEnum<T extends Record<string, string>>(e: T, value?: string): T[keyof T] | undefined {
    return value && (Object.values(e) as string[]).includes(value) ? (value as T[keyof T]) : undefined;
}

const statusVariant: Record<PostStatus, 'default' | 'secondary' | 'outline' | 'destructive'> = {
    DRAFT: 'secondary',
    PUBLISHED: 'default',
    DELETED: 'destructive',
};

const dateFormat = new Intl.DateTimeFormat('en', { dateStyle: 'medium' });

export const metadata = { title: 'Posts' };

export default function AdminPostsPage({ searchParams }: { searchParams: SearchParams }) {
    return (
        <div className="space-y-6 p-6">
            <div className="flex items-center justify-between gap-4">
                <h1 className="text-2xl font-semibold tracking-tight">Posts</h1>
                <Button nativeButton={false} render={<Link href="/admin/posts/new" />}>
                    <Plus className="size-4" />
                    New post
                </Button>
            </div>

            <PostsFilters />

            <Suspense fallback={<PostsListSkeleton />}>
                <PostsList searchParams={searchParams} />
            </Suspense>
        </div>
    );
}

function PostsListSkeleton() {
    return (
        <div className="rounded-md border" aria-busy="true">
            <div className="h-10 border-b" />
            {Array.from({ length: PAGE_SIZE }, (_, i) => (
                <div key={i} className="flex h-14.25 items-center gap-3 border-b px-2 last:border-b-0">
                    <div className="size-10 animate-pulse rounded bg-muted" />
                    <div className="h-4 w-1/3 animate-pulse rounded bg-muted" />
                </div>
            ))}
        </div>
    );
}

async function PostsList({ searchParams }: { searchParams: SearchParams }) {
    await io();
    const sp = await searchParams;

    const q = sp.q?.trim() || undefined;
    const status = parseEnum(PostStatus, sp.status);
    const type = parseEnum(PostType, sp.type);
    const requestedPage = Math.max(1, Number.parseInt(sp.page ?? '1', 10) || 1);

    const session = await auth();
    const user = session?.user;
    const isAuthor = user?.role === 'AUTHOR';

    const where: Prisma.PostWhereInput = {
        type,
        // Trash is hidden unless explicitly filtered
        status: status ?? { not: PostStatus.DELETED },
        ...(isAuthor && { ownerId: Number(user.id) }),
        ...(q && {
            OR: [{ title: { contains: q } }, { slug: { contains: q } }],
        }),
    };

    const total = await prisma.post.count({ where });
    const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
    const page = Math.min(requestedPage, totalPages);

    const posts = await prisma.post.findMany({
        where,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        skip: (page - 1) * PAGE_SIZE,
        take: PAGE_SIZE,
        select: {
            id: true,
            type: true,
            slug: true,
            title: true,
            status: true,
            isFeatured: true,
            viewCount: true,
            updatedAt: true,
            createdAt: true,
            owner: { select: { name: true } },
            image: { select: { thumbUrl: true, url: true, alt: true } },
            authors: {
                orderBy: { sortOrder: 'asc' },
                select: { user: { select: { name: true } } },
            },
            categories: { select: { category: { select: { name: true } } } },
            _count: { select: { comments: true } },
        },
    });

    const from = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
    const to = Math.min(page * PAGE_SIZE, total);

    // Keep filters in pagination links
    const baseParams = new URLSearchParams();
    if (q) baseParams.set('q', q);
    if (status) baseParams.set('status', status);
    if (type) baseParams.set('type', type);

    return (
        <div className="space-y-6">
            <div className="rounded-md border">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Title</TableHead>
                            <TableHead>Type</TableHead>
                            <TableHead>Status</TableHead>
                            <TableHead>Authors</TableHead>
                            <TableHead>Categories</TableHead>
                            <TableHead className="text-right">Views</TableHead>
                            <TableHead className="text-right">Comments</TableHead>
                            <TableHead>Date</TableHead>
                            <TableHead className="w-0" />
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {posts.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={9} className="h-32 text-center text-muted-foreground">
                                    No posts found.
                                </TableCell>
                            </TableRow>
                        ) : (
                            posts.map((post) => {
                                const authorNames = post.authors.length
                                    ? post.authors.map((a) => a.user.name)
                                    : [post.owner.name];
                                const thumb = post.image?.thumbUrl ?? post.image?.url;
                                const dateLabel = post.status === 'PUBLISHED' ? 'Published' : 'Modified';

                                return (
                                    <TableRow key={post.id}>
                                        <TableCell className="max-w-95">
                                            <div className="flex items-center gap-3">
                                                {thumb ? (
                                                    // eslint-disable-next-line @next/next/no-img-element
                                                    <img
                                                        src={thumb}
                                                        alt={post.image?.alt ?? ''}
                                                        className="size-10 shrink-0 rounded object-cover"
                                                    />
                                                ) : (
                                                    <div className="size-10 shrink-0 rounded bg-muted" />
                                                )}
                                                <div className="min-w-0">
                                                    <Link
                                                        href={`/admin/posts/${post.id}`}
                                                        className="flex items-center gap-1.5 font-medium hover:underline"
                                                    >
                                                        <span className="truncate">{post.title}</span>
                                                        {post.isFeatured && (
                                                            <Star className="size-3.5 shrink-0 fill-amber-400 text-amber-400" />
                                                        )}
                                                    </Link>
                                                    <p className="truncate text-xs text-muted-foreground">
                                                        /{post.slug}
                                                    </p>
                                                </div>
                                            </div>
                                        </TableCell>

                                        <TableCell>
                                            <Badge variant="outline" className="capitalize">
                                                {post.type.toLowerCase()}
                                            </Badge>
                                        </TableCell>

                                        <TableCell>
                                            <Badge variant={statusVariant[post.status]} className="capitalize">
                                                {post.status.toLowerCase()}
                                            </Badge>
                                        </TableCell>

                                        <TableCell className="text-sm">{authorNames.join(', ')}</TableCell>

                                        <TableCell>
                                            {post.categories.length ? (
                                                <div className="flex flex-wrap gap-1">
                                                    {post.categories.map((c) => (
                                                        <Badge key={c.category.name} variant="secondary">
                                                            {c.category.name}
                                                        </Badge>
                                                    ))}
                                                </div>
                                            ) : (
                                                <span className="text-muted-foreground">—</span>
                                            )}
                                        </TableCell>

                                        <TableCell className="text-right tabular-nums">
                                            {post.viewCount.toLocaleString()}
                                        </TableCell>

                                        <TableCell className="text-right tabular-nums">
                                            {post._count.comments}
                                        </TableCell>

                                        <TableCell className="whitespace-nowrap text-sm">
                                            <div>{dateFormat.format(post.createdAt)}</div>
                                            <div className="text-xs text-muted-foreground">{dateLabel}</div>
                                        </TableCell>

                                        <TableCell>
                                            <div className="flex gap-2">
                                                <Button
                                                    variant="outline"
                                                    size="sm"
                                                    nativeButton={false}
                                                    render={<Link href={`/admin/posts/${post.id}`} />}
                                                >
                                                    <Edit />
                                                </Button>

                                                <Button
                                                    variant="outline"
                                                    size="sm"
                                                    nativeButton={false}
                                                    render={<Link href={`/${post.slug}`} target="_blank" />}
                                                >
                                                    <ExternalLink />
                                                </Button>
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                );
                            })
                        )}
                    </TableBody>
                </Table>
            </div>

            <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
                <p className="text-sm text-muted-foreground">
                    Showing {from}–{to} of {total}
                </p>
                <PostsPagination page={page} totalPages={totalPages} baseParams={baseParams.toString()} />
            </div>
        </div>
    );
}
