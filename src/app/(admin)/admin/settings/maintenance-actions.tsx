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
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import type { ActionResult } from '@/lib/settings/schema';
import { clearSiteCache, pruneAnalytics, pruneAuditLogs, setMaintenanceMode } from './actions';
import { Button } from '@/components/ui/button';

export function MaintenanceModeCard({ initialEnabled }: { initialEnabled: boolean }) {
    const [enabled, setEnabled] = useState(initialEnabled);
    const [pending, setPending] = useState(false);
    const [result, setResult] = useState<ActionResult | null>(null);
    const [confirmOpen, setConfirmOpen] = useState(false);

    async function save(next: boolean) {
        if (pending) return;
        setPending(true);
        setResult(null);
        try {
            const r = await setMaintenanceMode(next);
            setResult(r);
            if (r.ok) setEnabled(next); // only change the switch once the server confirmed
        } catch {
            setResult({ ok: false, message: 'Something went wrong. Please try again.' });
        } finally {
            setPending(false);
        }
    }

    function onToggle(next: boolean) {
        if (next)
            setConfirmOpen(true); // turning ON needs confirmation
        else void save(false);
    }

    return (
        <Card>
            <CardHeader>
                <CardTitle>Maintenance mode</CardTitle>
                <CardDescription>
                    When on, every public page shows a maintenance message. Admin and login stay available.
                </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
                <div className="flex items-center justify-between gap-4 rounded-lg border p-4">
                    <div className="space-y-0.5">
                        <Label htmlFor="maintenance-mode">{enabled ? 'On' : 'Off'}</Label>
                        <p className="text-xs text-muted-foreground">
                            {enabled ? 'Visitors see the maintenance page.' : 'The site is live.'}
                        </p>
                    </div>
                    <div className="flex items-center gap-2">
                        {pending && <LoaderCircle className="size-4 animate-spin text-muted-foreground" />}
                        <Switch id="maintenance-mode" checked={enabled} disabled={pending} onCheckedChange={onToggle} />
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

            {/* Controlled: with Base UI, AlertDialogAction does not close the dialog by itself */}
            <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Turn on maintenance mode?</AlertDialogTitle>
                        <AlertDialogDescription>
                            All public pages will show the maintenance page until you turn it off. It takes effect
                            within a few seconds.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction
                            variant="destructive"
                            onClick={() => {
                                setConfirmOpen(false);
                                void save(true);
                            }}
                        >
                            Turn on
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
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
