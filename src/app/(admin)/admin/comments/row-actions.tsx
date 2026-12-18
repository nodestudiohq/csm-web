'use client';

import { useActionState, useEffect, useState, useTransition } from 'react';
import { Check, Eye, Loader2, ShieldAlert, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { deleteComment, replyToComment, setCommentStatus, type ReplyState } from './actions';

type Props = {
    id: number;
    name: string;
    email: string;
    body: string;
    status: 'PENDING' | 'APPROVED' | 'SPAM' | 'TRASH';
    postTitle: string;
    createdAt: string;
};

function ReplyForm({ id, onDone }: { id: number; onDone: () => void }) {
    const [state, formAction, pending] = useActionState<ReplyState, FormData>(replyToComment.bind(null, id), {});

    useEffect(() => {
        if (state.ok) onDone();
    }, [state, onDone]);

    return (
        <form action={formAction} className="space-y-3">
            <label htmlFor={`reply-${id}`} className="text-sm font-medium">
                Reply as editor
            </label>
            <Textarea id={`reply-${id}`} name="body" rows={4} maxLength={2000} required />
            {state.error && <p className="text-destructive text-xs">{state.error}</p>}
            <div className="flex justify-end">
                <Button type="submit" disabled={pending}>
                    {pending ? 'Posting…' : 'Post reply'}
                </Button>
            </div>
        </form>
    );
}

export function RowActions(p: Props) {
    const [open, setOpen] = useState(false);
    const [pending, startTransition] = useTransition();

    const run = (fn: () => Promise<void>) => startTransition(fn);

    return (
        <div className="flex justify-end gap-1">
            <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="View and reply"
                title="View and reply"
                onClick={() => setOpen(true)}
            >
                <Eye className="size-4" />
            </Button>

            {p.status !== 'APPROVED' && (
                <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label="Approve"
                    title="Approve"
                    disabled={pending}
                    className="text-muted-foreground hover:text-emerald-600"
                    onClick={() => run(() => setCommentStatus(p.id, 'APPROVED'))}
                >
                    {pending ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />}
                </Button>
            )}

            {p.status !== 'SPAM' && (
                <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label="Mark as spam"
                    title="Mark as spam"
                    disabled={pending}
                    className="text-muted-foreground hover:text-amber-600"
                    onClick={() => run(() => setCommentStatus(p.id, 'SPAM'))}
                >
                    <ShieldAlert className="size-4" />
                </Button>
            )}

            <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Delete"
                title="Delete"
                disabled={pending}
                className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                onClick={() => {
                    if (window.confirm(`Delete the comment by ${p.name}? Replies are deleted too.`)) {
                        run(() => deleteComment(p.id));
                    }
                }}
            >
                <Trash2 className="size-4" />
            </Button>

            <Dialog open={open} onOpenChange={setOpen}>
                <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
                    <DialogHeader>
                        <DialogTitle>Comment by {p.name}</DialogTitle>
                        <DialogDescription>
                            {p.email} · on “{p.postTitle}” · {p.createdAt}
                        </DialogDescription>
                    </DialogHeader>
                    <p className="bg-muted/50 rounded-lg border p-4 text-sm leading-relaxed wrap-break-word whitespace-pre-line">
                        {p.body}
                    </p>
                    <ReplyForm id={p.id} onDone={() => setOpen(false)} />
                </DialogContent>
            </Dialog>
        </div>
    );
}
