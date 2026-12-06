import sharp from 'sharp';

import {
    IMAGE_MASTER_MAX_HEIGHT,
    IMAGE_MASTER_MAX_WIDTH,
    MASTER_QUALITY,
    THUMBNAIL_HEIGHT,
    THUMBNAIL_QUALITY,
    THUMBNAIL_WIDTH,
} from './constants';

export type ProcessedImage = {
    master: {
        buffer: Buffer;
        width: number;
        height: number;
        mimeType: 'image/webp';
    };

    thumbnail: {
        buffer: Buffer;
        width: number;
        height: number;
        mimeType: 'image/webp';
    };
};

const MAX_INPUT_PIXELS = 50_000_000;

export async function processImage(input: Buffer): Promise<ProcessedImage> {
    const open = () => sharp(input, { limitInputPixels: MAX_INPUT_PIXELS }).rotate();

    const [masterResult, thumbnailResult] = await Promise.all([
        open()
            .resize({
                width: IMAGE_MASTER_MAX_WIDTH,
                height: IMAGE_MASTER_MAX_HEIGHT,
                fit: 'inside',
                withoutEnlargement: true,
            })
            .webp({ quality: MASTER_QUALITY, effort: 4 })
            .toBuffer({ resolveWithObject: true }),

        open()
            .resize({ width: THUMBNAIL_WIDTH, height: THUMBNAIL_HEIGHT, fit: 'cover', position: 'centre' })
            .webp({ quality: THUMBNAIL_QUALITY })
            .toBuffer({ resolveWithObject: true }),
    ]);

    return {
        master: {
            buffer: masterResult.data,
            width: masterResult.info.width,
            height: masterResult.info.height,
            mimeType: 'image/webp',
        },
        thumbnail: {
            buffer: thumbnailResult.data,
            width: thumbnailResult.info.width,
            height: thumbnailResult.info.height,
            mimeType: 'image/webp',
        },
    };
}
