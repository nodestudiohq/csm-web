import type { ZodError } from 'zod';

/** First error message per field: { name: "Name is required" } */
export function fieldErrors(error: ZodError) {
    const out: Record<string, string> = {};
    for (const issue of error.issues) {
        const field = String(issue.path[0] ?? '');
        if (field && !out[field]) out[field] = issue.message;
    }
    return out;
}
