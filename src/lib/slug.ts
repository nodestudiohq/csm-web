// Unicode-aware: keeps Bengali/Hindi/etc. letters and combining marks intact.
export function slugify(input: string): string {
    return input
        .normalize('NFC')
        .toLowerCase()
        .trim()
        .replace(/['’]/g, '')
        .replace(/[^\p{L}\p{M}\p{N}]+/gu, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 255);
}
