import { Suspense } from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import { MediaLibrary, type MediaSearchParams } from './media-library';

export function MediaPage({ searchParams }: { searchParams: MediaSearchParams }) {
    return (
        <div className="space-y-6">
            <div>
                <h2 className="text-2xl font-semibold tracking-tight">Media</h2>
                <p className="mt-1 text-sm text-muted-foreground">Upload and manage images and documents.</p>
            </div>

            <Suspense fallback={<MediaSkeleton />}>
                <MediaLibrary searchParams={searchParams} />
            </Suspense>
        </div>
    );
}

function MediaSkeleton() {
    return (
        <div className="space-y-4" aria-hidden="true">
            <Skeleton className="h-36 w-full rounded-xl" />
            <div className="flex gap-3">
                <Skeleton className="h-9 w-64" />
                <Skeleton className="h-9 w-48" />
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6">
                {Array.from({ length: 12 }).map((_, i) => (
                    <Skeleton key={i} className="aspect-square rounded-lg" />
                ))}
            </div>
        </div>
    );
}
