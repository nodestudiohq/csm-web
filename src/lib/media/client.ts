/**
 * S3 storage helpers for any S3-compatible server (AWS S3, MinIO, Garage, ...).
 *
 * Upload flow:
 *   1. The server creates a presigned POST form for `tmp/<key>` (createUploadForm).
 *   2. The browser uploads directly to the storage server.
 *   3. The server verifies the file (headObject + readFirstBytes), then
 *      promotes it to its final key with copyObject and removes the tmp copy.
 *   4. A scheduled job calls deleteStaleTmpObjects to clean abandoned uploads.
 */

import { env } from '@/env';
import {
    CopyObjectCommand,
    DeleteObjectsCommand,
    GetObjectCommand,
    HeadObjectCommand,
    ListObjectsV2Command,
    PutObjectCommand,
    S3Client,
} from '@aws-sdk/client-s3';
import { createPresignedPost } from '@aws-sdk/s3-presigned-post';
import { MAX_FILE_SIZE } from './constants';

/** Prefix where unverified, in-progress uploads live. */
const TMP_PREFIX = 'tmp/';

/** Object keys are unique and never overwritten, so they can be cached forever. */
const CACHE_CONTROL = 'public, max-age=31536000, immutable';

/**
 * Creates an S3 client for the given endpoint.
 *
 * Two clients are needed because the server usually reaches the storage
 * service over an internal address (S3_ENDPOINT), while the browser must use
 * a publicly reachable one (S3_PUBLIC_URL) that is baked into presigned URLs.
 */
function createClient(endpoint: string) {
    return new S3Client({
        // Must match the region configured on the server (MinIO: us-east-1, Garage: "garage").
        region: env.S3_REGION ?? 'us-east-1',
        endpoint: endpoint,
        // Self-hosted servers almost always use path-style URLs: https://host/bucket/key
        forcePathStyle: false,
        credentials: {
            accessKeyId: env.S3_ACCESS_KEY_ID,
            secretAccessKey: env.S3_SECRET_ACCESS_KEY,
        },
        // Newer SDK versions send checksum headers by default, which many
        // S3-compatible servers reject. Only send them when strictly required.
        requestChecksumCalculation: 'WHEN_REQUIRED',
        responseChecksumValidation: 'WHEN_REQUIRED',
    });
}

// Reuse clients across hot reloads in development so we don't leak connections.
const globalForS3 = globalThis as unknown as {
    s3Client?: S3Client;
    s3PresignerClient?: S3Client;
};

/** Client for server-side operations (internal endpoint). */
export const s3Client = globalForS3.s3Client ?? createClient(env.S3_ENDPOINT);

/** Client used only to sign browser-facing requests (public endpoint). */
const presigner = globalForS3.s3PresignerClient ?? createClient(env.S3_ENDPOINT);

if (env.NODE_ENV !== 'production') {
    globalForS3.s3Client = s3Client;
    globalForS3.s3PresignerClient = presigner;
}

/**
 * Creates a presigned POST form so the browser can upload straight to storage.
 *
 * @param key  Destination object key (typically under `tmp/`).
 * @param mime The MIME type the client declared; the upload must match it exactly.
 * @returns    `{ url, fields }` to be used as a multipart form submission.
 */
export function createUploadForm(key: string, mime: string) {
    return createPresignedPost(presigner, {
        Bucket: env.S3_BUCKET,
        Key: key,
        Expires: 300, // form is valid for 5 minutes (seconds)
        Fields: { 'Content-Type': mime },
        Conditions: [
            // Enforced by the storage server itself, whatever the client claims.
            ['content-length-range', 1, MAX_FILE_SIZE],
            // The uploaded Content-Type must equal the one we signed.
            ['eq', '$Content-Type', mime],
        ],
    });
}

/**
 * Fetches object metadata (size, type, ...) without downloading the body.
 *
 * @returns The metadata, or `null` if the object does not exist.
 *          Any other error is rethrown.
 */
export async function headObject(key: string) {
    try {
        return await s3Client.send(new HeadObjectCommand({ Bucket: env.S3_BUCKET, Key: key }));
    } catch (error) {
        const e = error as { name?: string; $metadata?: { httpStatusCode?: number } };
        if (e.name === 'NotFound' || e.$metadata?.httpStatusCode === 404) return null;
        throw error;
    }
}

/**
 * Reads the first bytes of an object using a ranged GET.
 * Enough to check the file signature ("magic bytes") without a full download.
 *
 * @param length Number of bytes to read (default 32).
 */
export async function readFirstBytes(key: string, length = 32) {
    const res = await s3Client.send(
        new GetObjectCommand({
            Bucket: env.S3_BUCKET,
            Key: key,
            Range: `bytes=0-${length - 1}`,
        })
    );
    if (!res.Body) throw new Error(`Empty response body for object "${key}"`);
    return res.Body.transformToByteArray();
}

/**
 * Copies an already-verified object to its final key.
 *
 * Metadata is replaced and set by the SERVER, so we never trust headers
 * supplied by the browser during upload.
 *
 * @param from        Source key (e.g. `tmp/abc`).
 * @param to          Destination key.
 * @param contentType Verified MIME type to store on the new object.
 */
export async function copyObject(from: string, to: string, contentType: string) {
    await s3Client.send(
        new CopyObjectCommand({
            Bucket: env.S3_BUCKET,
            // CopySource is a URL-style value, so keys must be encoded
            // (the "/" between bucket and key stays literal).
            CopySource: `${env.S3_BUCKET}/${encodeURIComponent(from).replace(/%2F/g, '/')}`,
            Key: to,
            MetadataDirective: 'REPLACE', // discard client-supplied metadata
            ContentType: contentType,
            CacheControl: CACHE_CONTROL,
            ACL: 'public-read',
        })
    );
}

/**
 * Uploads a server-generated file (e.g. a thumbnail) directly from memory.
 */
export async function putObject(key: string, body: Buffer, contentType: string) {
    await s3Client.send(
        new PutObjectCommand({
            Bucket: env.S3_BUCKET,
            Key: key,
            Body: body,
            ContentType: contentType,
            CacheControl: CACHE_CONTROL,
            ACL: 'public-read',
        })
    );
}

/** Downloads a whole object into memory. Avoid for very large files. */
export async function getObjectBuffer(key: string) {
    const res = await s3Client.send(new GetObjectCommand({ Bucket: env.S3_BUCKET, Key: key }));
    if (!res.Body) throw new Error(`Empty response body for object "${key}"`);
    return Buffer.from(await res.Body.transformToByteArray());
}

/** Deletes a single object. Succeeds silently if the key does not exist. */
export async function deleteObject(key: string) {
    const result = await s3Client.send(
        new ListObjectsV2Command({
            Bucket: env.S3_BUCKET,
            Prefix: `${key.replace(/\/+$/, '')}/`,
        })
    );

    const objects = result.Contents ?? [];

    if (objects.length === 0) return;

    await s3Client.send(
        new DeleteObjectsCommand({
            Bucket: env.S3_BUCKET,
            Delete: {
                Objects: objects.filter((obj) => obj.Key).map((obj) => ({ Key: obj.Key })),
                Quiet: true,
            },
        })
    );
}

/**
 * Removes files left in `tmp/` by uploads that never finished (closed tab,
 * lost connection). Works on any S3-compatible server; no lifecycle rules needed.
 *
 * @param olderThanHours Only delete objects older than this (default 24h).
 * @param maxDeletes     Safety cap per run, so one job can't run unbounded.
 * @returns              Number of objects deleted.
 */
export async function deleteStaleTmpObjects(olderThanHours = 24, maxDeletes = 1000) {
    const cutoff = Date.now() - olderThanHours * 3_600_000; // hours -> ms
    let continuationToken: string | undefined;
    let deleted = 0;

    do {
        // Listings are paginated (up to 1000 keys per page).
        const page = await s3Client.send(
            new ListObjectsV2Command({
                Bucket: env.S3_BUCKET,
                Prefix: TMP_PREFIX,
                ContinuationToken: continuationToken,
            })
        );

        for (const obj of page.Contents ?? []) {
            // Skip incomplete entries and anything newer than the cutoff.
            if (!obj.Key || !obj.LastModified || obj.LastModified.getTime() > cutoff) continue;

            await deleteObject(obj.Key);
            deleted++;

            if (deleted >= maxDeletes) return deleted;
        }

        continuationToken = page.IsTruncated ? page.NextContinuationToken : undefined;
    } while (continuationToken);

    return deleted;
}

export function getPublicObjectUrl(key: string) {
    return `${env.S3_PUBLIC_URL}/${key}`;
}
