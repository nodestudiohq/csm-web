export type Podcast = {
    id: number;
    slug: string;
    title: string;
    description: string | null;
    youtubeId: string | null;
    thumbnailUrl: string | null | undefined;
    category: { name: string; slug: string } | null;
    createdAt: string; // ISO
};
