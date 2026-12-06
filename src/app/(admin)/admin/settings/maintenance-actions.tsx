'use client';

import { useState } from 'react';
import { CircleAlert, CircleCheck, LoaderCircle } from 'lucide-react';
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import type { ActionResult } from '@/lib/settings/schema';
import { clearSiteCache, pruneAnalytics, pruneAuditLogs } from './actions';

export function MaintenanceActions() {
    return (
        <Card>
            <CardHeader>
                <CardTitle>Maintenance</CardTitle>
                <CardDescription>Housekeeping tasks. Destructive actions ask for confirmation.</CardDescription>
            </CardHeader>
            <CardContent className="divide-y">
                <Row
                    title="Clear site cache"
                    description="Rebuild public pages so recent changes show up immediately."
                    buttonLabel="Clear cache"
                    run={() => clearSiteCache()}
                />
                <Row
                    title="Delete old page views"
                    description="Removes raw visit records older than the period you choose. Daily totals are kept."
                    buttonLabel="Delete"
                    destructive
                    daysOptions={[30, 90, 180, 365]}
                    defaultDays={90}
                    run={(days) => pruneAnalytics(days)}
                />
                <Row
                    title="Delete old audit logs"
                    description="Removes login and activity records older than the period you choose."
                    buttonLabel="Delete"
                    destructive
                    daysOptions={[90, 180, 365]}
                    defaultDays={180}
                    run={(days) => pruneAuditLogs(days)}
                />
            </CardContent>
        </Card>
    );
}

function Row({
    title,
    description,
    buttonLabel,
    run,
    destructive,
    daysOptions,
    defaultDays = 0,
}: {
    title: string;
    description: string;
    buttonLabel: string;
    run: (days: number) => Promise<ActionResult>;
    destructive?: boolean;
    daysOptions?: number[];
    defaultDays?: number;
}) {
    const [days, setDays] = useState(defaultDays);
    const [pending, setPending] = useState(false);
    const [result, setResult] = useState<ActionResult | null>(null);
    const [confirmOpen, setConfirmOpen] = useState(false);

    async function execute() {
        if (pending) return;
        setPending(true);
        setResult(null);
        try {
            setResult(await run(days));
        } catch {
            setResult({ ok: false, message: 'Something went wrong. Please try again.' });
        } finally {
            setPending(false);
        }
    }

    const label = pending ? 'Working…' : buttonLabel;
    const spinner = pending && <LoaderCircle className="animate-spin" />;

    return (
        <div className="space-y-2 py-4 first:pt-0 last:pb-0">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0 flex-1 space-y-0.5">
                    <p className="text-sm font-medium">{title}</p>
                    <p className="text-xs text-muted-foreground">{description}</p>
                </div>

                <div className="flex items-center gap-2">
                    {daysOptions && (
                        <select
                            aria-label={`${title}: older than`}
                            value={days}
                            disabled={pending}
                            onChange={(e) => setDays(Number(e.target.value))}
                            className="h-9 rounded-md border border-input bg-background px-2 text-sm disabled:opacity-60"
                        >
                            {daysOptions.map((d) => (
                                <option key={d} value={d}>
                                    Older than {d} days
                                </option>
                            ))}
                        </select>
                    )}

                    {destructive ? (
                        // Controlled: with Base UI, AlertDialogAction does NOT close the dialog by itself
                        <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
                            {/* Base UI uses `render` (not asChild) to merge onto your own element */}
                            <AlertDialogTrigger render={<Button variant="destructive" disabled={pending} />}>
                                {spinner}
                                {label}
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                                <AlertDialogHeader>
                                    <AlertDialogTitle>{title}?</AlertDialogTitle>
                                    <AlertDialogDescription>
                                        This permanently deletes records older than {days} days and cannot be undone.
                                    </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                                    <AlertDialogAction
                                        variant="destructive"
                                        onClick={() => {
                                            setConfirmOpen(false);
                                            execute();
                                        }}
                                    >
                                        Yes, delete
                                    </AlertDialogAction>
                                </AlertDialogFooter>
                            </AlertDialogContent>
                        </AlertDialog>
                    ) : (
                        <Button variant="outline" onClick={execute} disabled={pending}>
                            {spinner}
                            {label}
                        </Button>
                    )}
                </div>
            </div>

            <div aria-live="polite" className="text-sm">
                {result?.ok && (
                    <p className="flex items-center gap-1.5 text-green-600 dark:text-green-400">
                        <CircleCheck className="size-4" /> {result.message}
                    </p>
                )}
                {result && !result.ok && (
                    <p role="alert" className="flex items-center gap-1.5 text-destructive">
                        <CircleAlert className="size-4" /> {result.message}
                    </p>
                )}
            </div>
        </div>
    );
}
