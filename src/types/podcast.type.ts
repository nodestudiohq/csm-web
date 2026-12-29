export type Podcast = {
    id: number;
    slug: string;
    title: string;
    description: string | null;
    youtubeId: string | null;
    thumbnailUrl: string | null; // null = use the YouTube thumbnail
    category: { name: string; slug: string };
    isPublic: boolean;
    createdAt: string; // ISO
};
