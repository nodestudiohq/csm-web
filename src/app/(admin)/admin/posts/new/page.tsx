import { Suspense } from 'react';
import { io } from 'next/cache';

import { requireRole } from '@/lib/auth/guards';

import { PostForm } from '../post-form';
import { loadFormOptions } from '../form-options';
import { randomUUID } from 'node:crypto';

export const metadata = { title: 'New post' };

export default function NewPostPage() {
    return (
        <div className="space-y-6 p-6">
            <h1 className="text-2xl font-semibold tracking-tight">New post</h1>

            <Suspense fallback={<FormSkeleton />}>
                <NewPostFormLoader />
            </Suspense>
        </div>
    );
}

function FormSkeleton() {
    return (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]" aria-busy="true">
            <div className="space-y-6">
                <div className="h-105 animate-pulse rounded-lg border bg-muted/40" />
                <div className="h-48 animate-pulse rounded-lg border bg-muted/40" />
            </div>
            <div className="space-y-6">
                <div className="h-64 animate-pulse rounded-lg border bg-muted/40" />
                <div className="h-48 animate-pulse rounded-lg border bg-muted/40" />
            </div>
        </div>
    );
}

async function NewPostFormLoader() {
    await io();
    const session = await requireRole(['ADMIN', 'AUTHOR', 'EDITOR']);
    const { categories, tags, users, appUrl } = await loadFormOptions();

    return (
        <PostForm
            key={randomUUID()}
            appUrl={appUrl}
            currentUserId={Number(session.user.id)}
            categories={categories}
            tags={tags}
            users={users}
        />
    );
}
