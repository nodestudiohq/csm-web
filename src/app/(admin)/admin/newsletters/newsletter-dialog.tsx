'use client';

import { useActionState, useEffect, useState } from 'react';
import { Pencil, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { DatePicker } from '../podcasts/date-picker'; // the same picker as the podcast form
import { createNewsletter, getNewsletterForEdit, updateNewsletter, type NewsletterFormState } from './actions';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';

function todayLocal() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function NewsletterForm({ id, onDone }: { id?: number; onDone: () => void }) {
    const action = id ? updateNewsletter.bind(null, id) : createNewsletter;
    const [state, formAction, pending] = useActionState<NewsletterFormState, FormData>(action, {});

    // Controlled, because React clears uncontrolled fields after a form action, which would wipe a big paste
    const [date, setDate] = useState(todayLocal());
    const [content, setContent] = useState('');
    const [isActive, setIsActive] = useState(true);
    const [loading, setLoading] = useState(Boolean(id));
    const [loadFailed, setLoadFailed] = useState(false);
    const fe = state.fieldErrors ?? {};

    useEffect(() => {
        if (!id) return;
        let alive = true;
        getNewsletterForEdit(id)
            .then((r) => {
                if (!alive) return;
                if (r) {
                    setDate(r.date);
                    setContent(r.content);
                    setIsActive(r.isActive);
                } else setLoadFailed(true);
            })
            .catch(() => alive && setLoadFailed(true))
            .finally(() => alive && setLoading(false));
        return () => {
            alive = false;
        };
    }, [id]);

    useEffect(() => {
        if (state.ok) onDone();
    }, [state, onDone]);

    if (loading) return <div className="h-72 animate-pulse rounded-lg bg-muted/40" aria-busy="true" />;
    if (loadFailed)
        return <p className="text-sm text-destructive">Could not load this newsletter. Close and try again.</p>;

    return (
        <form action={formAction} className="space-y-5">
            {state.error && (
                <p role="alert" className="rounded-md border p-3 text-sm text-destructive">
                    {state.error}
                </p>
            )}

            <div className="space-y-1.5">
                <label htmlFor="nl-date" className="text-sm font-medium">
                    Date
                </label>
                <DatePicker id="nl-date" name="date" value={date} onChange={setDate} />
                {fe.date?.map((e) => (
                    <p key={e} className="text-xs text-destructive">
                        {e}
                    </p>
                ))}
            </div>

            <div className="space-y-1.5">
                <label htmlFor="nl-content" className="text-sm font-medium">
                    Newsletter HTML
                </label>
                <Textarea
                    id="nl-content"
                    name="content"
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    spellCheck={false}
                    placeholder="Paste the full HTML copied from Mailchimp"
                    className="min-h-72 font-mono text-xs"
                />
                <p className="text-xs text-muted-foreground tabular-nums">
                    {content.length.toLocaleString()} / 1,000,000 characters
                </p>
                <input type="hidden" name="isActive" value={String(isActive)} />
                <div className="flex items-center justify-between gap-4 rounded-lg border p-4">
                    <div className="space-y-0.5">
                        <Label htmlFor="nl-active">Show on the website</Label>
                        <p className="text-xs text-muted-foreground">
                            {isActive ? 'Visible in the public archive.' : 'Hidden. Only admins can see it here.'}
                        </p>
                    </div>
                    <Switch id="nl-active" checked={isActive} onCheckedChange={setIsActive} />
                </div>
                {fe.content?.map((e) => (
                    <p key={e} className="text-xs text-destructive">
                        {e}
                    </p>
                ))}
            </div>

            <div className="flex justify-end gap-3">
                <Button type="button" variant="outline" onClick={onDone} disabled={pending}>
                    Cancel
                </Button>
                <Button type="submit" disabled={pending}>
                    {pending ? 'Saving…' : id ? 'Save changes' : 'Add newsletter'}
                </Button>
            </div>
        </form>
    );
}

export function NewsletterDialog({ id }: { id?: number }) {
    const [open, setOpen] = useState(false);
    const isEdit = id !== undefined;

    return (
        <>
            {isEdit ? (
                <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label="Edit newsletter"
                    title="Edit"
                    className="text-muted-foreground hover:text-foreground"
                    onClick={() => setOpen(true)}
                >
                    <Pencil className="size-4" />
                </Button>
            ) : (
                <Button type="button" onClick={() => setOpen(true)}>
                    <Plus className="size-4" />
                    Add newsletter
                </Button>
            )}

            <Dialog open={open} onOpenChange={setOpen}>
                <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
                    <DialogHeader>
                        <DialogTitle>{isEdit ? 'Edit newsletter' : 'Add newsletter'}</DialogTitle>
                        <DialogDescription>
                            Pick the send date and paste the HTML from Mailchimp. The URL is created from the date.
                        </DialogDescription>
                    </DialogHeader>
                    {/* mounted only while open, so every opening starts fresh */}
                    {open && <NewsletterForm id={id} onDone={() => setOpen(false)} />}
                </DialogContent>
            </Dialog>
        </>
    );
}
