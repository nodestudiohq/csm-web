import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
    /* config options here */
    output: 'standalone',
    cacheComponents: true,
    partialPrefetching: false,
    // assetPrefix: process.env.NODE_ENV === 'production' ? 'https://cybersecurity-magazine.com' : undefined,

    async headers() {
        return [
            {
                source: '/_next/static/:path*',
                headers: [{ key: 'Access-Control-Allow-Origin', value: 'https://ja.cybersecurity-magazine.com' }],
            },
        ];
    },
    turbopack: {
        rules: {
            '*.css': {
                loaders: ['@tailwindcss/turbopack'],
                as: '*.css',
            },
        },
    },
    images: {
        remotePatterns: [
            {
                protocol: 'https',
                hostname: 's3-mjd-1.nodecloud.in',
                pathname: '/csm/**',
            },
            {
                protocol: 'https',
                hostname: 'cselibrary.nyc3.cdn.digitaloceanspaces.com',
                pathname: '/media/**',
            },
        ],
    },
    serverExternalPackages: ['geoip-lite'],
    // experimental: {
    //     serverActions: {
    //         allowedOrigins: ['ja.cybersecurity-magazine.com'],
    //     },
    // },
};

export default nextConfig;
