import type { MetadataRoute } from 'next';
import { env } from '@/env';

export default function robots(): MetadataRoute.Robots {
    return {
        rules: [
            {
                userAgent: '*',
                allow: '/',
                disallow: ['/admin', '/api/', '/auth', '/login'],
            },
        ],
        sitemap: `${env.APP_URL}/sitemap.xml`,
        host: env.APP_URL,
    };
}
