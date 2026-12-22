import { NextRequest, NextResponse } from 'next/server';
import { randomUUID } from 'crypto';
import {
    copyObject,
    deleteObject,
    getObjectBuffer,
    getPublicObjectUrl,
    headObject,
    putObject,
} from '@/lib/media/client';

import { prisma } from '@/lib/prisma';
import { IMAGE_MIME_TYPES, PDF_MIME_TYPES, MEDIA_PREFIX } from '@/lib/media/constants';
import { processImage } from '@/lib/media/process-image';
import { auth } from '@/lib/auth/auth';

export async function POST(request: NextRequest) {
    try {
        const body = await request.json();
        const session = await auth();
        const tmpKey = String(body.key ?? '').trim();
        const fileName = String(body.fileName ?? '').trim();
        const alt = body.alt == null ? null : String(body.alt).trim().slice(0, 255);

        if (!tmpKey.startsWith('tmp/')) {
            return NextResponse.json(
                {
                    message: 'Invalid temporary upload key.',
                },
                {
                    status: 400,
                }
            );
        }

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

        /*
         * Make sure the temporary object actually
         * exists in S3.
         */
        const object = await headObject(tmpKey);

        if (!object) {
            return NextResponse.json(
                {
                    message: 'Uploaded file was not found.',
                },
                {
                    status: 404,
                }
            );
        }

        const originalSize = Number(object.ContentLength ?? 0);

        if (!originalSize || originalSize <= 0) {
            return NextResponse.json(
                {
                    message: 'Uploaded file is empty.',
                },
                {
                    status: 400,
                }
            );
        }

        /*
         * IMPORTANT:
         *
         * Do not trust the MIME type sent
         * by the browser.
         *
         * We inspect the actual object.
         */
        const input = await getObjectBuffer(tmpKey);

        const detected = await detectMediaType(input);

        if (!detected) {
            await deleteObject(tmpKey);

            return NextResponse.json(
                {
                    message: 'Unsupported or invalid media file.',
                },
                {
                    status: 400,
                }
            );
        }

        /*
         * Generate a unique folder for the
         * two stored variants.
         */
        const mediaFolder = `${MEDIA_PREFIX}${randomUUID()}`;

        /*
         * IMAGE
         */
        if (IMAGE_MIME_TYPES.has(detected.mimeType)) {
            const processed = await processImage(input);
            const masterKey = `${mediaFolder}/master.webp`;
            const thumbnailKey = `${mediaFolder}/thumbnail.webp`;

            /*
             * Store only two image objects.
             */
            await Promise.all([
                putObject(masterKey, processed.master.buffer, 'image/webp'),
                putObject(thumbnailKey, processed.thumbnail.buffer, 'image/webp'),
            ]);

            /*
             * Original temporary object
             * is no longer needed.
             */
            await deleteObject(tmpKey);
            const masterUrl = getPublicObjectUrl(masterKey);
            const thumbnailUrl = getPublicObjectUrl(thumbnailKey);

            const media = await prisma.media.create({
                data: {
                    fileName: fileName,
                    uploaderId: Number(session?.user.id),
                    key: mediaFolder,
                    url: masterUrl,
                    thumbUrl: thumbnailUrl,
                    mimeType: 'image/webp',
                    size: processed.master.buffer.length,
                    width: processed.master.width,
                    height: processed.master.height,
                    alt: alt,
                },
            });

            return NextResponse.json(media, {
                status: 201,
            });
        }

        /*
         * PDF
         *
         * For now we preserve the PDF itself
         * as the master.
         *
         * No image resizing is applied.
         */
        if (PDF_MIME_TYPES.has(detected.mimeType)) {
            const extension = 'pdf';
            const masterKey = `${mediaFolder}/master.${extension}`;
            await copyObject(tmpKey, masterKey, 'application/pdf');
            await deleteObject(tmpKey);
            const masterUrl = getPublicObjectUrl(masterKey);
            const media = await prisma.media.create({
                data: {
                    fileName,
                    uploaderId: Number(session?.user.id),
                    key: mediaFolder,
                    url: masterUrl,
                    thumbUrl: null,
                    mimeType: 'application/pdf',
                    size: originalSize,
                    width: null,
                    height: null,
                    alt,
                },
            });

            return NextResponse.json(media, {
                status: 201,
            });
        }

        return NextResponse.json(
            {
                message: 'Unsupported media type.',
            },
            {
                status: 400,
            }
        );
    } catch (error) {
        console.error('Complete media upload:', error);

        return NextResponse.json(
            {
                message: 'Unable to process uploaded media.',
            },
            {
                status: 500,
            }
        );
    }
}

async function detectMediaType(buffer: Buffer) {
    const { fileTypeFromBuffer } = await import('file-type');

    const detected = await fileTypeFromBuffer(buffer);

    if (!detected) {
        return null;
    }

    if (detected.mime === 'application/pdf') {
        return {
            mimeType: 'application/pdf',
        };
    }

    if (IMAGE_MIME_TYPES.has(detected.mime)) {
        return {
            mimeType: detected.mime,
        };
    }

    return null;
}
