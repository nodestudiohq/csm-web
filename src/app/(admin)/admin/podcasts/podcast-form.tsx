'use client';

import { useActionState, useEffect, useState } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import type { Media } from '@/components/media/media-picker-dialog';
import { FeaturedImageField } from '../posts/featured-image-field'; // the same picker the post form uses
import { parseYoutubeId, youtubeThumb, youtubeWatch } from '@/lib/youtube';
import { createPodcast, updatePodcast, type PodcastFormState } from './actions';
import { DatePicker } from './date-picker';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';

export type PodcastCategoryOption = { id: number; name: string };

export type Podcast = {
    id: number;
    title: string;
    slug: string;
    description: string | null;
    youtubeId: string | null;
    categoryId: number;
    thumbnail: Media | null;
    isPublic: boolean;
    createdAt: string; // YYYY-MM-DD
};

function todayLocal() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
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
            {hint && !errors?.length && <p className="text-xs text-muted-foreground">{hint}</p>}
            {errors?.map((e) => (
                <p key={e} className="text-xs text-destructive">
                    {e}
                </p>
            ))}
        </div>
    );
}

export function PodcastForm({
    podcast,
    categories,
    onDone,
}: {
    podcast?: Podcast;
    categories: PodcastCategoryOption[];
    onDone: () => void;
}) {
    const action = podcast ? updatePodcast.bind(null, podcast.id) : createPodcast;
    const [state, formAction, pending] = useActionState<PodcastFormState, FormData>(action, {});
    const [url, setUrl] = useState(podcast?.youtubeId ? youtubeWatch(podcast.youtubeId) : '');
    const [date, setDate] = useState(podcast?.createdAt ?? todayLocal());
    const [thumb, setThumb] = useState<Media | null>(podcast?.thumbnail ?? null);
    const [description, setDescription] = useState(podcast?.description ?? '');
    const [isPublic, setIsPublic] = useState(podcast?.isPublic ?? true);
    const previewId = parseYoutubeId(url);
    const fe = state.fieldErrors ?? {};

    useEffect(() => {
        if (state.ok) onDone();
    }, [state, onDone]);

    if (categories.length === 0) {
        return (
            <div className="space-y-4 text-sm">
                <p>Create at least one podcast category before adding an episode.</p>
                <Button render={<Link href="/admin/podcasts/categories" />} nativeButton={false}>
                    Create a category
                </Button>
            </div>
        );
    }

    return (
        <form action={formAction} className="space-y-5">
            <input type="hidden" name="thumbnailId" value={thumb?.id ?? ''} />

            {state.error && (
                <p role="alert" className="rounded-md border p-3 text-sm text-destructive">
                    {state.error}
                </p>
            )}

            <Field label="Title" name="title" errors={fe.title}>
                <Input id="title" name="title" defaultValue={podcast?.title} required maxLength={200} />
            </Field>

            <div className="grid gap-5 sm:grid-cols-2">
                <Field label="Category" name="categoryId" errors={fe.categoryId}>
                    <select
                        id="categoryId"
                        name="categoryId"
                        required
                        defaultValue={podcast?.categoryId ?? ''}
                        className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                    >
                        <option value="" disabled>
                            Choose a category
                        </option>
                        {categories.map((c) => (
                            <option key={c.id} value={c.id}>
                                {c.name}
                            </option>
                        ))}
                    </select>
                </Field>

                <Field label="Slug" name="slug" errors={fe.slug} hint="Empty = generated from the title.">
                    <Input id="slug" name="slug" defaultValue={podcast?.slug} maxLength={200} />
                </Field>
            </div>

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
                />
            </Field>

            <Field
                label="Description"
                name="description"
                errors={fe.description}
                hint={`${description.length}/2000 · optional`}
            >
                <Textarea
                    id="description"
                    name="description"
                    rows={4}
                    maxLength={2000}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                />
            </Field>

            <div className="space-y-1.5">
                <span className="text-sm font-medium">Thumbnail</span>
                <FeaturedImageField media={thumb} onChange={setThumb} />
                {/* what visitors see when no thumbnail is picked */}
                {!thumb && (
                    <div className="mt-2 aspect-video w-48 overflow-hidden rounded-md border bg-muted">
                        {previewId ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={youtubeThumb(previewId, 'mqdefault')} alt="" className="size-full object-cover" />
                        ) : null}
                    </div>
                )}
                <p className="text-xs text-muted-foreground">Optional. Without it, the YouTube thumbnail is used.</p>
            </div>

            <Field label="Date" name="createdAt" errors={fe.createdAt} hint="Shown as the publish date.">
                <DatePicker id="createdAt" name="createdAt" value={date} onChange={setDate} />
            </Field>
            <input type="hidden" name="isPublic" value={String(isPublic)} />
            <div className="flex items-center justify-between gap-4 rounded-lg border p-4">
                <div className="space-y-0.5">
                    <Label htmlFor="isPublic">Public</Label>
                    <p className="text-xs text-muted-foreground">
                        {isPublic ? 'Visible on the website.' : 'Private. Only visible here in the admin.'}
                    </p>
                </div>
                <Switch id="isPublic" checked={isPublic} onCheckedChange={setIsPublic} />
            </div>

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
