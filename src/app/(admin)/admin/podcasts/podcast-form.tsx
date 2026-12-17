'use client';

import { useActionState, useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { parseYoutubeId, youtubeThumb, youtubeWatch } from '@/lib/youtube';
import { createPodcast, updatePodcast, type PodcastFormState } from './actions';
import { DatePicker } from './date-picker';
import { Podcast } from '@/types/podcast.type';

// createdAt: YYYY-MM-DD

function todayLocal() {
    const d = new Date();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${d.getFullYear()}-${m}-${day}`;
}

function Field({
    label,
    name,
    errors,
    hint,
    children,
}: {
    label: string;
    name: string;
    errors?: string[];
    hint?: string;
    children: React.ReactNode;
}) {
    return (
        <div className="space-y-1.5">
            <label htmlFor={name} className="text-sm font-medium">
                {label}
            </label>
            {children}
            {hint && !errors?.length && <p className="text-muted-foreground text-xs">{hint}</p>}
            {errors?.map((e) => (
                <p key={e} className="text-destructive text-xs">
                    {e}
                </p>
            ))}
        </div>
    );
}

export function PodcastForm({ podcast, onDone }: { podcast?: Podcast; onDone: () => void }) {
    const action = podcast ? updatePodcast.bind(null, podcast.id) : createPodcast;
    const [state, formAction, pending] = useActionState<PodcastFormState, FormData>(action, {});
    const [url, setUrl] = useState(podcast ? youtubeWatch(podcast.youtubeId) : '');
    const [date, setDate] = useState(podcast?.createdAt ?? todayLocal());
    const previewId = parseYoutubeId(url);
    const fe = state.fieldErrors ?? {};

    useEffect(() => {
        if (state.ok) onDone();
    }, [state, onDone]);

    return (
        <form action={formAction} className="space-y-5">
            {state.error && (
                <p role="alert" className="text-destructive rounded-md border p-3 text-sm">
                    {state.error}
                </p>
            )}

            <Field label="Title" name="title" errors={fe.title}>
                <Input id="title" name="title" defaultValue={podcast?.title} required maxLength={200} />
            </Field>

            <Field label="Slug" name="slug" errors={fe.slug} hint="Leave empty to generate from the title.">
                <Input id="slug" name="slug" defaultValue={podcast?.slug} maxLength={200} />
            </Field>

            <Field
                label="YouTube URL"
                name="youtubeUrl"
                errors={fe.youtubeUrl}
                hint="Paste any YouTube link (watch, youtu.be, shorts or embed)."
            >
                <Input
                    id="youtubeUrl"
                    name="youtubeUrl"
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                    placeholder="https://www.youtube.com/watch?v=..."
                    required
                />
            </Field>

            <div className="bg-muted aspect-video w-full overflow-hidden rounded-lg border">
                {previewId ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                        src={youtubeThumb(previewId, 'hqdefault')}
                        alt="Video preview"
                        className="size-full object-cover"
                    />
                ) : (
                    <div className="text-muted-foreground flex size-full items-center justify-center text-sm">
                        Video preview appears here
                    </div>
                )}
            </div>

            <Field label="Date" name="createdAt" errors={fe.createdAt} hint="Shown as the publish date.">
                <DatePicker id="createdAt" name="createdAt" value={date} onChange={setDate} />
            </Field>

            <div className="flex justify-end gap-3">
                <Button type="button" variant="outline" onClick={onDone} disabled={pending}>
                    Cancel
                </Button>
                <Button type="submit" disabled={pending}>
                    {pending ? 'Saving…' : podcast ? 'Save changes' : 'Create'}
                </Button>
            </div>
        </form>
    );
}
