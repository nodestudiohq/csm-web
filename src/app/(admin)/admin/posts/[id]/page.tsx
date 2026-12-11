import { Suspense } from 'react';

import { PostForm } from '../post-form';
import { getEditPostData } from './actions';
import { randomUUID } from 'crypto';

export const metadata = { title: 'Edit post' };

export default function EditPostPage({ params }: { params: Promise<{ id: string }> }) {
    return (
        <div className="space-y-6 p-6">
            <h1 className="text-2xl font-semibold tracking-tight">Edit post</h1>

            <Suspense fallback={<FormSkeleton />}>
                <EditPostFormLoader params={params} />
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

async function EditPostFormLoader({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    const { initial, appUrl, currentUserId, categories, tags, users } = await getEditPostData(id);

    return (
        <PostForm
            key={`${randomUUID()}`}
            post={initial}
            appUrl={appUrl}
            currentUserId={currentUserId}
            categories={categories}
            tags={tags}
            users={users}
        />
    );
}
