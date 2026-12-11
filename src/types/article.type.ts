import { Author } from './author.type';
import { Category } from './category.type';

export type Article = {
    slug: string;
    title: string;
    summary?: string;
    readMinutes: number;
    meta: {
        title?: string;
        description?: string;
    };
    image?: {
        url: string;
        thumbnail?: string;
    };
    categories: Category[];
    authors: Author[];
    createdAt: string;
};
