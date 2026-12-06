import type { Metadata } from 'next';
import { MediaPage } from '@/components/media/media-page';
import type { MediaSearchParams } from '@/components/media/media-library';

export const metadata: Metadata = { title: 'Media' };

export default function AdminMediaPage({ searchParams }: { searchParams: MediaSearchParams }) {
    return <MediaPage searchParams={searchParams} />;
}
