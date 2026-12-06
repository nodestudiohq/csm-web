import { NextRequest, NextResponse } from 'next/server';
import { randomUUID } from 'crypto';

import { createUploadForm } from '@/lib/media/client';

import { ALLOWED_MEDIA_TYPES, MAX_FILE_SIZE, MEDIA_TMP_PREFIX } from '@/lib/media/constants';

// export const runtime = 'nodejs';

export async function GET(request: NextRequest) {
    const searchParams = request.nextUrl.searchParams;
    const page = Math.max(Number(searchParams.get('page') ?? 1), 1);

    const limit = Math.min(Math.max(Number(searchParams.get('limit') ?? 40), 1), 100);

    const search = searchParams.get('search')?.trim() ?? '';

    const { prisma } = await import('@/lib/prisma');

    const where = {
        ...(search
            ? {
                  fileName: {
                      contains: search,
                  },
              }
            : {}),
    };

    const [items, total] = await Promise.all([
        prisma.media.findMany({
            where,
            orderBy: {
                createdAt: 'desc',
            },
            skip: (page - 1) * limit,
            take: limit,
        }),

        prisma.media.count({
            where,
        }),
    ]);

    return NextResponse.json({
        items,
        pagination: {
            page,
            limit,
            total,
            pages: Math.ceil(total / limit),
        },
    });
}

export async function POST(request: NextRequest) {
    try {
        const body = await request.json();
        const fileName = String(body.fileName ?? '').trim();
        const mimeType = String(body.mimeType ?? '')
            .trim()
            .toLowerCase();

        const size = Number(body.size ?? 0);

        console.log(`size is : ${JSON.stringify(body)}`);

        if (!fileName) {
            return NextResponse.json(
                {
                    message: 'File name is required.',
                },
                {
                    status: 400,
                }
            );
        }

        if (!ALLOWED_MEDIA_TYPES.has(mimeType)) {
            return NextResponse.json(
                {
                    message: 'Unsupported media type.',
                },
                {
                    status: 400,
                }
            );
        }

        if (!Number.isFinite(size) || size <= 0) {
            return NextResponse.json(
                {
                    message: 'Invalid file size.',
                },
                {
                    status: 400,
                }
            );
        }

        if (size > MAX_FILE_SIZE) {
            return NextResponse.json(
                {
                    message: 'File is too large.',
                },
                {
                    status: 413,
                }
            );
        }

        const extension = getExtension(fileName, mimeType);
        const uploadId = randomUUID().toString();
        const key = `${MEDIA_TMP_PREFIX}${uploadId}.${extension}`;
        const upload = await createUploadForm(key, mimeType);

        return NextResponse.json({
            upload: {
                key,
                url: upload.url,
                fields: upload.fields,
            },

            maxFileSize: MAX_FILE_SIZE,
        });
    } catch (error) {
        console.error('Create media upload:', error);

        return NextResponse.json(
            {
                message: 'Unable to create media upload.',
            },
            {
                status: 500,
            }
        );
    }
}

function getExtension(fileName: string, mimeType: string) {
    const originalExtension = fileName.split('.').pop()?.toLowerCase();

    if (originalExtension) {
        return originalExtension;
    }

    switch (mimeType) {
        case 'image/jpeg':
            return 'jpg';

        case 'image/png':
            return 'png';

        case 'image/webp':
            return 'webp';

        case 'image/avif':
            return 'avif';

        case 'image/gif':
            return 'gif';

        case 'application/pdf':
            return 'pdf';

        default:
            return 'bin';
    }
}
