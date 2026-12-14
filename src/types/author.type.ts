export type Author = {
    name: string;
    slug: string;
    bio?: string;
    photo?: {
        url: string;
        thumbnail?: string;
    };
};
