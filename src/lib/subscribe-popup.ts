const KEY = 'cm:sub-popup';

export function popupSnoozedUntil(): number {
    try {
        const n = Number(localStorage.getItem(KEY));
        return Number.isFinite(n) ? n : 0;
    } catch {
        return 0;
    }
}

// The later date always wins, so closing the popup after subscribing can't shorten the year-long snooze
export function snoozeSubscribePopup(days: number) {
    try {
        const until = Date.now() + days * 86_400_000;
        if (until > popupSnoozedUntil()) localStorage.setItem(KEY, String(until));
    } catch {}
}
