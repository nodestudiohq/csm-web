'use client';

import { useActionState, useId } from 'react';
import { CheckCircle2, Loader2, Send } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { sendContact, type ContactState } from './actions';

function Err({ list }: { list?: string[] }) {
    return list?.map((e) => (
        <p key={e} className="text-xs text-red-500">
            {e}
        </p>
    ));
}

export function ContactForm({ token }: { token: string }) {
    const uid = useId();
    const [state, formAction, pending] = useActionState<ContactState, FormData>(sendContact, {});
    const fe = state.fieldErrors ?? {};
    const v = state.values;

    if (state.ok) {
        return (
            <div
                role="status"
                aria-live="polite"
                className="cm-surface cm-border flex items-start gap-3 rounded-2xl border p-6"
            >
                <CheckCircle2 className="mt-0.5 size-6 shrink-0 text-emerald-500" aria-hidden="true" />
                <div className="space-y-1">
                    <p className="font-semibold">Message sent</p>
                    <p className="cm-fg-2 text-sm">
                        Thank you for reaching out. We usually reply within 1 to 2 working days.
                    </p>
                </div>
            </div>
        );
    }

    return (
        <form action={formAction} className="cm-surface cm-border space-y-5 rounded-2xl border p-6 sm:p-8">
            <input type="hidden" name="token" value={token} />

            {state.error && (
                <p role="alert" className="rounded-md border border-red-500/40 p-3 text-sm text-red-500">
                    {state.error}
                </p>
            )}

            <div className="grid gap-5 sm:grid-cols-2">
                <div className="space-y-1.5">
                    <label htmlFor={`${uid}-name`} className="text-sm font-medium">
                        Name
                    </label>
                    <Input
                        id={`${uid}-name`}
                        name="name"
                        required
                        maxLength={80}
                        autoComplete="name"
                        defaultValue={v?.name}
                    />
                    <Err list={fe.name} />
                </div>
                <div className="space-y-1.5">
                    <label htmlFor={`${uid}-email`} className="text-sm font-medium">
                        Email
                    </label>
                    <Input
                        id={`${uid}-email`}
                        name="email"
                        type="email"
                        required
                        maxLength={254}
                        autoComplete="email"
                        defaultValue={v?.email}
                    />
                    <Err list={fe.email} />
                </div>
            </div>

            <div className="space-y-1.5">
                <label htmlFor={`${uid}-subject`} className="text-sm font-medium">
                    Subject
                </label>
                <Input id={`${uid}-subject`} name="subject" required maxLength={120} defaultValue={v?.subject} />
                <Err list={fe.subject} />
            </div>

            <div className="space-y-1.5">
                <label htmlFor={`${uid}-message`} className="text-sm font-medium">
                    Message
                </label>
                <Textarea
                    id={`${uid}-message`}
                    name="message"
                    required
                    rows={7}
                    maxLength={3000}
                    defaultValue={v?.message}
                />
                <Err list={fe.message} />
            </div>

            {/* honeypot */}
            <input
                type="text"
                name="website"
                tabIndex={-1}
                autoComplete="off"
                aria-hidden="true"
                className="absolute left-[-9999px] h-0 w-0 opacity-0"
            />

            <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="cm-muted text-xs">We use your email only to reply to this message.</p>
                <Button type="submit" disabled={pending} className="cm-btn-brand">
                    {pending ? (
                        <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                    ) : (
                        <Send className="size-4" aria-hidden="true" />
                    )}
                    {pending ? 'Sending…' : 'Send message'}
                </Button>
            </div>
        </form>
    );
}
