'use client';

import { useActionState, useEffect, useId, useState, useTransition } from 'react';
import { CheckCircle2, Loader2, MessageSquare, Reply, Send } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { fmtDate, initials } from '@/lib/ui';
import { loadMoreComments, submitComment } from '@/app/(public)/comments/actions';
import type { CommentFormState, PublicComment, PublicReply } from '@/types/comment.type';
import { openConsentSettings, useConsent } from '@/lib/consent';

/* ---------- remembered commenter (browser only) ---------- */

const STORE = 'cm:commenter';
type Profile = { name: string; email: string; url: string };

function loadProfile(): Profile | null {
    try {
        const p = JSON.parse(localStorage.getItem(STORE) ?? 'null');
        if (p && typeof p.name === 'string' && typeof p.email === 'string') {
            return { name: p.name, email: p.email, url: typeof p.url === 'string' ? p.url : '' };
        }
    } catch {
        // storage blocked or corrupted: behave as if nothing is saved
    }
    return null;
}

function saveProfile(p: Profile) {
    try {
        localStorage.setItem(STORE, JSON.stringify(p));
    } catch {}
}

function forgetProfile() {
    try {
        localStorage.removeItem(STORE);
    } catch {}
}

/* ---------- form ---------- */

function Err({ list }: { list?: string[] }) {
    return list?.map((e) => (
        <p key={e} className="text-xs text-red-500">
            {e}
        </p>
    ));
}

type FormProps = {
    postId: number;
    parentId: number | null;
    onPosted: (c: PublicReply, parentId: number | null) => void;
    onClose?: () => void; // reply forms only
};

function FormInner({ postId, parentId, onPosted, onClose, onAnother }: FormProps & { onAnother: () => void }) {
    const uid = useId();
    const [state, formAction, pending] = useActionState<CommentFormState, FormData>(
        submitComment.bind(null, postId, parentId),
        {}
    );
    const [profile, setProfile] = useState<Profile | null>(null);
    const [editing, setEditing] = useState(false);
    const [remember, setRemember] = useState(true);
    const fe = state.fieldErrors ?? {};

    const { consent } = useConsent();
    const canRemember = Boolean(consent?.preferences);

    // replace the old `useEffect(() => setProfile(loadProfile()), [])`
    useEffect(() => setProfile(canRemember ? loadProfile() : null), [canRemember]);

    useEffect(() => setProfile(loadProfile()), []);

    useEffect(() => {
        if (!state.ok) return;
        if (state.values && remember) {
            const p = { name: state.values.name, email: state.values.email, url: state.values.url };
            saveProfile(p);
            setProfile(p);
            setEditing(false);
        }
        if (state.comment) onPosted(state.comment, state.parentId ?? null);
        // runs once per submission result
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [state]);

    if (state.ok) {
        return (
            <div
                role="status"
                aria-live="polite"
                className="cm-surface cm-border flex items-start gap-3 rounded-2xl border p-5"
            >
                <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-emerald-500" aria-hidden="true" />
                <div className="space-y-2">
                    <p className="text-sm">{state.message}</p>
                    <button
                        type="button"
                        onClick={onClose ?? onAnother}
                        className="cm-brand-text text-sm font-semibold hover:underline"
                    >
                        {onClose ? 'Close' : 'Write another comment'}
                    </button>
                </div>
            </div>
        );
    }

    const showFields = !profile || editing;
    const v = state.values;
    const hiddenError = !showFields ? (fe.name?.[0] ?? fe.email?.[0] ?? fe.url?.[0]) : undefined;

    return (
        <form action={formAction} className="cm-surface cm-border space-y-4 rounded-2xl border p-5 sm:p-6">
            <h3 className="text-lg font-extrabold [font-family:var(--font-display)]">
                {parentId ? 'Write a reply' : 'Leave a comment'}
            </h3>

            {(state.error || hiddenError) && (
                <p role="alert" className="rounded-md border border-red-500/40 p-3 text-sm text-red-500">
                    {state.error ?? hiddenError}
                </p>
            )}

            {showFields ? (
                <>
                    <div className="grid gap-4 sm:grid-cols-2">
                        <div className="space-y-1.5">
                            <label htmlFor={`${uid}-name`} className="text-sm font-medium">
                                Name
                            </label>
                            <Input
                                id={`${uid}-name`}
                                name="name"
                                required
                                maxLength={64}
                                autoComplete="name"
                                defaultValue={v?.name ?? profile?.name}
                            />
                            <Err list={fe.name} />
                        </div>
                        <div className="space-y-1.5">
                            <label htmlFor={`${uid}-email`} className="text-sm font-medium">
                                Email <span className="cm-muted font-normal">(not published)</span>
                            </label>
                            <Input
                                id={`${uid}-email`}
                                name="email"
                                type="email"
                                required
                                maxLength={255}
                                autoComplete="email"
                                defaultValue={v?.email ?? profile?.email}
                            />
                            <Err list={fe.email} />
                        </div>
                    </div>

                    <div className="space-y-1.5">
                        <label htmlFor={`${uid}-url`} className="text-sm font-medium">
                            Website <span className="cm-muted font-normal">(optional)</span>
                        </label>
                        <Input
                            id={`${uid}-url`}
                            name="url"
                            type="url"
                            maxLength={255}
                            autoComplete="url"
                            placeholder="https://"
                            defaultValue={v?.url ?? profile?.url}
                        />
                        <Err list={fe.url} />
                    </div>
                </>
            ) : (
                <>
                    <input type="hidden" name="name" value={profile!.name} />
                    <input type="hidden" name="email" value={profile!.email} />
                    <input type="hidden" name="url" value={profile!.url} />
                    <p className="text-sm">
                        Commenting as <span className="font-semibold">{profile!.name}</span>{' '}
                        <span className="cm-muted">·</span>{' '}
                        <button
                            type="button"
                            onClick={() => setEditing(true)}
                            className="cm-brand-text font-semibold hover:underline"
                        >
                            Change
                        </button>{' '}
                        <span className="cm-muted">·</span>{' '}
                        <button
                            type="button"
                            onClick={() => {
                                forgetProfile();
                                setProfile(null);
                                setEditing(false);
                            }}
                            className="cm-muted hover:underline"
                        >
                            Not you?
                        </button>
                    </p>
                </>
            )}

            <div className="space-y-1.5">
                <label htmlFor={`${uid}-content`} className="text-sm font-medium">
                    Comment
                </label>
                <Textarea
                    id={`${uid}-content`}
                    name="content"
                    required
                    rows={parentId ? 3 : 5}
                    maxLength={2000}
                    defaultValue={v?.content}
                />
                <Err list={fe.content} />
            </div>

            {/* honeypot */}
            <input
                type="text"
                name="company"
                tabIndex={-1}
                autoComplete="off"
                aria-hidden="true"
                className="absolute left-[-9999px] h-0 w-0 opacity-0"
            />

            <div className="flex flex-wrap items-center justify-between gap-3">
                {/* {showFields ? (
                    <label className="cm-muted flex items-center gap-2 text-xs">
                        <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
                        Remember my details in this browser
                    </label>
                ) : (
                    <span className="cm-muted text-xs">Comments are reviewed before they appear.</span>
                )} */}

                {canRemember ? (
                    <label className="cm-muted flex items-center gap-2 text-xs">
                        <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
                        Remember my details in this browser
                    </label>
                ) : (
                    <button
                        type="button"
                        onClick={openConsentSettings}
                        className="cm-muted text-xs underline hover:text-foreground"
                    >
                        Allow preference cookies to remember my details
                    </button>
                )}

                <div className="flex gap-2">
                    {onClose && (
                        <Button type="button" variant="outline" onClick={onClose} disabled={pending}>
                            Cancel
                        </Button>
                    )}
                    <Button type="submit" disabled={pending} className="cm-btn-brand">
                        {pending ? (
                            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                        ) : (
                            <Send className="size-4" aria-hidden="true" />
                        )}
                        {pending ? 'Posting…' : parentId ? 'Post reply' : 'Post comment'}
                    </Button>
                </div>
            </div>
        </form>
    );
}

// the key remounts the form after "Write another comment"
function CommentForm(props: FormProps) {
    const [k, setK] = useState(0);
    return <FormInner key={k} {...props} onAnother={() => setK((n) => n + 1)} />;
}

/* ---------- list ---------- */

const safeUrl = (u: string | null) => (u && /^https?:\/\//i.test(u) ? u : null);

function Item({ c, small = false, action }: { c: PublicReply; small?: boolean; action?: React.ReactNode }) {
    const url = safeUrl(c.url);
    return (
        <div className="flex gap-3">
            <span
                aria-hidden="true"
                className={`grid shrink-0 place-items-center rounded-full text-xs font-semibold ${small ? 'size-8' : 'size-10'}`}
                style={{ background: 'var(--cm-fg)', color: 'var(--cm-bg)' }}
            >
                {initials(c.name)}
            </span>
            <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                    {url ? (
                        <a
                            href={url}
                            target="_blank"
                            rel="nofollow ugc noopener noreferrer"
                            className="font-semibold hover:underline"
                        >
                            {c.name}
                        </a>
                    ) : (
                        <span className="font-semibold">{c.name}</span>
                    )}
                    <time dateTime={c.createdAt} className="cm-muted text-xs">
                        {fmtDate(c.createdAt)}
                    </time>
                </div>
                {/* rendered as text by React, never as HTML */}
                <p className="cm-fg-2 mt-1 text-sm leading-relaxed wrap-break-word whitespace-pre-line">{c.content}</p>
                {action}
            </div>
        </div>
    );
}

export function Comments({
    postId,
    initial,
    initialCursor,
    initialTotal,
}: {
    postId: number;
    initial: PublicComment[];
    initialCursor: number | null;
    initialTotal: number;
}) {
    const [items, setItems] = useState(initial);
    const [cursor, setCursor] = useState(initialCursor);
    const [total, setTotal] = useState(initialTotal);
    const [replyTo, setReplyTo] = useState<number | null>(null);
    const [loadError, setLoadError] = useState(false);
    const [loading, startLoading] = useTransition();

    function onPosted(c: PublicReply, parentId: number | null) {
        setTotal((t) => t + 1);
        setItems((prev) =>
            parentId === null
                ? [{ ...c, replies: [] }, ...prev.filter((x) => x.id !== c.id)]
                : prev.map((x) =>
                      x.id === parentId && !x.replies.some((r) => r.id === c.id)
                          ? { ...x, replies: [...x.replies, c] }
                          : x
                  )
        );
        if (parentId !== null) setReplyTo(null);
    }

    function loadMore() {
        if (cursor === null) return;
        setLoadError(false);
        startLoading(async () => {
            try {
                const r = await loadMoreComments(postId, cursor);
                setItems((prev) => {
                    const seen = new Set(prev.map((x) => x.id));
                    return [...prev, ...r.comments.filter((x) => !seen.has(x.id))];
                });
                setCursor(r.nextCursor);
            } catch {
                setLoadError(true);
            }
        });
    }

    return (
        <section id="comments" aria-labelledby="comments-title" className="scroll-mt-24 space-y-8">
            <h2
                id="comments-title"
                className="flex items-center gap-2 text-2xl font-extrabold tracking-tight [font-family:var(--font-display)]"
            >
                <MessageSquare className="size-6" aria-hidden="true" />
                Comments {total > 0 && <span className="cm-muted text-lg">({total})</span>}
            </h2>

            <CommentForm postId={postId} parentId={null} onPosted={onPosted} />

            {items.length === 0 ? (
                <p className="cm-fg-2 text-sm">No comments yet. Be the first to share your thoughts.</p>
            ) : (
                <ul className="space-y-6">
                    {items.map((c) => (
                        <li key={c.id} className="cm-border border-b pb-6 last:border-b-0">
                            <Item
                                c={c}
                                action={
                                    <button
                                        type="button"
                                        onClick={() => setReplyTo(replyTo === c.id ? null : c.id)}
                                        aria-expanded={replyTo === c.id}
                                        className="cm-muted hover:text-foreground mt-2 inline-flex items-center gap-1 text-xs font-medium"
                                    >
                                        <Reply className="size-3.5" aria-hidden="true" />
                                        Reply
                                    </button>
                                }
                            />

                            {c.replies.length > 0 && (
                                <ul className="cm-border mt-4 ml-5 space-y-4 border-l-2 pl-5">
                                    {c.replies.map((r) => (
                                        <li key={r.id}>
                                            <Item c={r} small />
                                        </li>
                                    ))}
                                </ul>
                            )}

                            {replyTo === c.id && (
                                <div className="mt-4 ml-5 pl-5">
                                    <CommentForm
                                        postId={postId}
                                        parentId={c.id}
                                        onPosted={onPosted}
                                        onClose={() => setReplyTo(null)}
                                    />
                                </div>
                            )}
                        </li>
                    ))}
                </ul>
            )}

            {cursor !== null && (
                <div className="flex flex-col items-center gap-2">
                    <Button type="button" variant="outline" onClick={loadMore} disabled={loading}>
                        {loading && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
                        {loading ? 'Loading…' : 'Load more comments'}
                    </Button>
                    {loadError && (
                        <p role="alert" className="text-xs text-red-500">
                            Couldn’t load more comments. Please try again.
                        </p>
                    )}
                </div>
            )}
        </section>
    );
}
