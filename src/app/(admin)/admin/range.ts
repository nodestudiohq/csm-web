export const RANGES = [7, 30, 90] as const;
export type Range = (typeof RANGES)[number];

export const parseRange = (raw?: string): Range => {
    const n = Number(raw);
    return (RANGES as readonly number[]).includes(n) ? (n as Range) : 30;
};
