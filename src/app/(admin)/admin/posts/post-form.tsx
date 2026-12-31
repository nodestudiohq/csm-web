'use client';

import { useActionState, useEffect, useRef, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ChevronDownIcon, Plus, Search } from 'lucide-react';
import { toast } from 'sonner';
import { CategoryFormDialog } from '@/app/(admin)/admin/categories/category-form-dialog';
import { UserFormDialog } from '@/app/(admin)/admin/users/user-form-dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import type { CategoryRow } from '@/lib/categories/schema';
import { slugify } from '@/lib/slug';

import { autosavePost, createPost, updatePost, type AutosaveInput } from './actions';
import { FeaturedImageField } from './featured-image-field';
import { HtmlEditor } from './html-editor';
import { Media } from '@/components/media/media-picker-dialog';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { TagRow } from '../tags/schema';
import { TagFormDialog } from '../tags/tag-form-dialog';

type UserOption = { id: number; name: string };

type Values = {
    type: 'POST' | 'PAGE';
    title: string;
    slug: string;
    summary: string;
    content: string;
    status: 'DRAFT' | 'PUBLISHED' | 'DELETED';
    isFeatured: boolean;
    allowComments: boolean;
    noIndex: boolean;
    categoryIds: number[];
    tagIds: number[];
    authorIds: number[]; // order = byline order, first is the primary author
    metaTitle: string;
    metaDescription: string;
    createdAt: Date;
};

/** Shape of an existing post passed in by the edit page. Omit the prop to create a new post. */
export type PostFormInitial = Values & {
    id: number;
    image: Media | null;
};

// Base UI's Select needs an `items` map to show labels instead of raw values
const TYPE_ITEMS = { POST: 'Post', PAGE: 'Page' };
const STATUS_ITEMS = { DRAFT: 'Draft', PUBLISHED: 'Published', DELETED: 'Deleted' };
// A new post can't start out deleted, so that option only appears when editing
const CREATE_STATUS_ITEMS = { DRAFT: 'Draft', PUBLISHED: 'Published' };

const AUTOSAVE_DELAY_MS = 2000;

type AutosaveState =
    | { state: 'idle' }
    | { state: 'saving' }
    | { state: 'saved'; at: Date }
    | { state: 'error'; message: string };

const toggleId = (list: number[], id: number) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);

const mergeIds = (list: number[], added: number[]) => [...list, ...added.filter((id) => !list.includes(id))];

function initialValues(post: PostFormInitial | undefined, currentUserId: number): Values {
    if (!post) {
        return {
            type: 'POST',
            title: '',
            slug: '',
            summary: '',
            content: '',
            status: 'DRAFT',
            isFeatured: false,
            allowComments: true,
            noIndex: false,
            categoryIds: [],
            tagIds: [],
            authorIds: [currentUserId],
            metaTitle: '',
            metaDescription: '',
            createdAt: new Date(),
        };
    }

    return {
        type: post.type,
        title: post.title,
        slug: post.slug,
        summary: post.summary,
        content: post.content,
        status: post.status,
        isFeatured: post.isFeatured,
        allowComments: post.allowComments,
        noIndex: post.noIndex,
        categoryIds: post.categoryIds,
        tagIds: post.tagIds,
        authorIds: post.authorIds,
        metaTitle: post.metaTitle,
        metaDescription: post.metaDescription,
        createdAt: post.createdAt,
    };
}

// The dialogs only report a message, not the saved record. After a save we refresh the
// server data, then select whatever ids showed up in the refreshed list.
function useAutoSelectNew(ids: number[], select: (added: number[]) => void) {
    const [seen, setSeen] = useState(() => new Set(ids));
    const [waiting, setWaiting] = useState(false);

    const added = ids.filter((id) => !seen.has(id));
    if (added.length > 0) {
        setSeen(new Set(ids));
        if (waiting) {
            setWaiting(false);
            select(added);
        }
    }

    return () => setWaiting(true);
}

function Panel({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
    return (
        <section className="space-y-4 rounded-lg border p-4">
            <div className="flex items-center justify-between">
                <h2 className="text-sm font-medium">{title}</h2>
                {action}
            </div>
            {children}
        </section>
    );
}

function AddButton({ onClick }: { onClick: () => void }) {
    return (
        <Button type="button" variant="ghost" size="sm" className="-my-1 h-7" onClick={onClick}>
            <Plus className="size-3.5" />
            Add
        </Button>
    );
}

const matches = (name: string, query: string) => name.toLowerCase().includes(query.trim().toLowerCase());

function ListSearch({ value, onChange, label }: { value: string; onChange: (v: string) => void; label: string }) {
    return (
        <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
                type="search"
                value={value}
                onChange={(e) => onChange(e.target.value)}
                // Enter inside a form would submit the whole post
                onKeyDown={(e) => {
                    if (e.key === 'Enter') e.preventDefault();
                }}
                placeholder={label}
                aria-label={label}
                autoComplete="off"
                className="h-8 pl-8 text-sm"
            />
        </div>
    );
}

function Field({
    label,
    htmlFor,
    error,
    hint,
    children,
}: {
    label: string;
    htmlFor?: string;
    error?: string;
    hint?: string;
    children: ReactNode;
}) {
    return (
        <div className="space-y-1.5">
            <Label htmlFor={htmlFor}>{label}</Label>
            {children}
            {error ? (
                <p className="text-xs text-destructive">{error}</p>
            ) : hint ? (
                <p className="text-xs text-muted-foreground">{hint}</p>
            ) : null}
        </div>
    );
}

export function PostForm({
    post,
    appUrl,
    currentUserId,
    categories,
    tags,
    users,
}: {
    /** Pass an existing post to edit it; leave undefined to create a new one */
    post?: PostFormInitial;
    /** env.APP_URL (no trailing slash), shown in front of the slug */
    appUrl: string;
    currentUserId: number;
    categories: CategoryRow[];
    tags: TagRow[];
    users: UserOption[];
}) {
    // A new post gets an id after its first autosave; from then on, saving it is an update
    const [postId, setPostId] = useState<number | null>(post?.id ?? null);
    const isEdit = postId !== null;

    // updatePost receives the id as its first argument: updatePost(id, prevState, formData)
    const action = postId !== null ? updatePost.bind(null, postId) : createPost;
    const [state, formAction, isPending] = useActionState(action, undefined);

    // On edit the slug already exists, so never auto-regenerate it from the title
    const [slugTouched, setSlugTouched] = useState(Boolean(post));
    const [featured, setFeatured] = useState<Media | null>(post?.image ?? null);
    const [categoryDialogOpen, setCategoryDialogOpen] = useState(false);
    const [tagDialogOpen, setTagDialogOpen] = useState(false);
    const [userDialogOpen, setUserDialogOpen] = useState(false);

    const [categoryQuery, setCategoryQuery] = useState('');
    const [tagQuery, setTagQuery] = useState('');
    const [authorQuery, setAuthorQuery] = useState('');

    const visibleCategories = categories.filter((c) => matches(c.name, categoryQuery));
    const visibleTags = tags.filter((t) => matches(t.name, tagQuery));
    const visibleUsers = users.filter((u) => matches(u.name, authorQuery));

    const [v, setV] = useState<Values>(() => initialValues(post, currentUserId));

    function set<K extends keyof Values>(key: K, value: Values[K]) {
        setV((prev) => ({ ...prev, [key]: value }));
    }

    // ---- Autosave (drafts only: saving a live post would change the public page) ----
    const autosaveEnabled = !post || post.status === 'DRAFT';

    // Everything that gets autosaved. `status` is deliberately left out: autosave never publishes.
    const snapshot = JSON.stringify({
        type: v.type,
        title: v.title,
        slug: v.slug,
        summary: v.summary,
        content: v.content,
        metaTitle: v.metaTitle,
        metaDescription: v.metaDescription,
        noIndex: v.noIndex,
        isFeatured: v.isFeatured,
        allowComments: v.allowComments,
        imageId: featured?.id ?? null,
        categoryIds: v.categoryIds,
        tagIds: v.tagIds,
        authorIds: v.authorIds,
    } satisfies AutosaveInput);

    const lastSaved = useRef(snapshot); // what the server already has
    const failedSnapshot = useRef<string | null>(null); // don't retry the same failing content in a loop
    const autosaving = useRef(false);
    const isPendingRef = useRef(false);
    const [autosave, setAutosave] = useState<AutosaveState>({ state: 'idle' });
    const [tick, setTick] = useState(0); // re-runs the effect after a save finishes

    useEffect(() => {
        isPendingRef.current = isPending;
    }, [isPending]);

    useEffect(() => {
        if (!autosaveEnabled) return;
        if (snapshot === lastSaved.current || snapshot === failedSnapshot.current) return;

        const payload = JSON.parse(snapshot) as AutosaveInput;
        if (!payload.title.trim()) return;

        const timer = setTimeout(async () => {
            // Never overlap saves, and never race with the user's own Save/Publish click
            if (autosaving.current || isPendingRef.current) return;
            autosaving.current = true;
            setAutosave({ state: 'saving' });

            try {
                const result = await autosavePost(postId, payload);
                if (result.ok) {
                    lastSaved.current = snapshot;
                    failedSnapshot.current = null;
                    if (postId === null) {
                        setPostId(result.id);
                        // Make a refresh land on the edit page instead of creating a duplicate
                        window.history.replaceState(null, '', `/admin/posts/${result.id}`);
                    }
                    setAutosave({ state: 'saved', at: new Date(result.savedAt) });
                } else {
                    failedSnapshot.current = snapshot;
                    setAutosave({ state: 'error', message: result.message });
                }
            } catch {
                failedSnapshot.current = snapshot;
                setAutosave({ state: 'error', message: 'network problem.' });
            } finally {
                autosaving.current = false;
                setTick((n) => n + 1);
            }
        }, AUTOSAVE_DELAY_MS);

        return () => clearTimeout(timer);
    }, [autosaveEnabled, snapshot, tick, postId]);

    const autosaveLabel = !autosaveEnabled
        ? 'Autosave only works on drafts.'
        : autosave.state === 'saving'
          ? 'Saving draft…'
          : autosave.state === 'saved'
            ? `Draft saved at ${autosave.at.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
            : autosave.state === 'error'
              ? `Couldn't autosave: ${autosave.message}`
              : isEdit
                ? 'Autosave is on.'
                : 'Autosaves as a draft once you add a title.';

    const expectNewCategory = useAutoSelectNew(
        categories.map((c) => c.id),
        (added) => setV((prev) => ({ ...prev, categoryIds: mergeIds(prev.categoryIds, added) }))
    );
    const expectNewTag = useAutoSelectNew(
        tags.map((c) => c.id),
        (added) => setV((prev) => ({ ...prev, tagIds: mergeIds(prev.tagIds, added) }))
    );
    const expectNewUser = useAutoSelectNew(
        users.map((u) => u.id),
        (added) => setV((prev) => ({ ...prev, authorIds: mergeIds(prev.authorIds, added) }))
    );

    function handleCategorySaved(message: string) {
        toast.success(message);
        setCategoryDialogOpen(false);
        expectNewCategory();
        // router.refresh();
    }

    function handleTagSaved(message: string) {
        toast.success(message);
        setTagDialogOpen(false);
        expectNewTag();
        // router.refresh();
    }

    function handleUserSaved(message: string) {
        toast.success(message);
        setUserDialogOpen(false);
        expectNewUser();
        // router.refresh();
    }

    const err = (key: string) => state?.errors?.[key]?.[0];

    const submitLabel =
        v.status === 'PUBLISHED' ? (isEdit ? 'Update' : 'Publish') : v.status === 'DELETED' ? 'Save' : 'Save draft';
    const isPost = v.type === 'POST';
    const statusItems = isEdit ? STATUS_ITEMS : CREATE_STATUS_ITEMS;

    const [dateOpen, setDateOpen] = useState(false);

    return (
        <>
            <form action={formAction} className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
                <input type="hidden" name="type" value={v.type} />
                <input type="hidden" name="status" value={v.status} />
                <input type="hidden" name="createdAt" value={v.createdAt.toISOString()} />
                <input type="hidden" name="imageId" value={featured?.id ?? ''} />
                <input type="hidden" name="isFeatured" value={String(v.isFeatured)} />
                <input type="hidden" name="allowComments" value={String(v.allowComments)} />
                <input type="hidden" name="noIndex" value={String(v.noIndex)} />
                {v.categoryIds.map((id) => (
                    <input key={`c-${id}`} type="hidden" name="categoryIds" value={id} />
                ))}
                {v.tagIds.map((id) => (
                    <input key={`t-${id}`} type="hidden" name="tagIds" value={id} />
                ))}
                {v.authorIds.map((id) => (
                    <input key={`a-${id}`} type="hidden" name="authorIds" value={id} />
                ))}

                {/* Main column */}
                <div className="space-y-6">
                    <Panel title="Content">
                        <Field label="Title" htmlFor="title" error={err('title')}>
                            <Input
                                id="title"
                                name="title"
                                value={v.title}
                                maxLength={255}
                                placeholder="Post title"
                                onChange={(e) => {
                                    set('title', e.target.value);
                                    if (!slugTouched) set('slug', slugify(e.target.value));
                                }}
                            />
                        </Field>

                        <Field
                            label="Slug"
                            htmlFor="slug"
                            error={err('slug')}
                            hint={
                                isEdit
                                    ? 'Changing the slug changes the post URL and its canonical URL.'
                                    : 'Generated from the title until you edit it. Also used as the canonical URL.'
                            }
                        >
                            <div className="flex items-center gap-2">
                                <span className="shrink-0 text-sm text-muted-foreground">{appUrl}/</span>
                                <Input
                                    id="slug"
                                    name="slug"
                                    value={v.slug}
                                    maxLength={255}
                                    onChange={(e) => {
                                        setSlugTouched(true);
                                        set('slug', e.target.value);
                                    }}
                                    onBlur={() => set('slug', slugify(v.slug))}
                                />
                            </div>
                        </Field>

                        <Field label="Content" error={err('content')}>
                            {/* The editor only reads `value` once on mount, which is what we want for edit */}
                            <HtmlEditor
                                value={v.content}
                                onChange={(html) => set('content', html)}
                                invalid={Boolean(err('content'))}
                            />
                            <input type="hidden" name="content" value={v.content} />
                        </Field>

                        <Field
                            label="Summary"
                            htmlFor="summary"
                            error={err('summary')}
                            hint={`${v.summary.length}/500 · short summary shown in listings`}
                        >
                            <Textarea
                                id="summary"
                                name="summary"
                                value={v.summary}
                                maxLength={500}
                                onChange={(e) => set('summary', e.target.value)}
                                className="min-h-20"
                            />
                        </Field>
                    </Panel>

                    <Panel title="SEO">
                        <Field
                            label="Meta title"
                            htmlFor="metaTitle"
                            error={err('metaTitle')}
                            hint={`${v.metaTitle.length}/70 · defaults to the title`}
                        >
                            <Input
                                id="metaTitle"
                                name="metaTitle"
                                value={v.metaTitle}
                                maxLength={70}
                                onChange={(e) => set('metaTitle', e.target.value)}
                            />
                        </Field>

                        <Field
                            label="Meta description"
                            htmlFor="metaDescription"
                            error={err('metaDescription')}
                            hint={`${v.metaDescription.length}/160 · defaults to the excerpt`}
                        >
                            <Textarea
                                id="metaDescription"
                                name="metaDescription"
                                value={v.metaDescription}
                                maxLength={160}
                                onChange={(e) => set('metaDescription', e.target.value)}
                                className="min-h-20"
                            />
                        </Field>

                        <div className="flex items-center justify-between">
                            <Label htmlFor="noIndex">Hide from search engines</Label>
                            <Switch
                                id="noIndex"
                                checked={v.noIndex}
                                onCheckedChange={(checked) => set('noIndex', checked)}
                            />
                        </div>
                    </Panel>
                </div>

                {/* Sidebar */}
                <aside className="space-y-6">
                    <Panel title="Publish">
                        <Field label="Type">
                            <Select
                                items={TYPE_ITEMS}
                                value={v.type}
                                onValueChange={(x) => x && set('type', x as Values['type'])}
                            >
                                <SelectTrigger className="w-full">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    {Object.entries(TYPE_ITEMS).map(([value, label]) => (
                                        <SelectItem key={value} value={value}>
                                            {label}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </Field>

                        <Field label="Status">
                            <Select
                                items={statusItems}
                                value={v.status}
                                onValueChange={(x) => x && set('status', x as Values['status'])}
                            >
                                <SelectTrigger className="w-full">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    {Object.entries(statusItems).map(([value, label]) => (
                                        <SelectItem key={value} value={value}>
                                            {label}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </Field>

                        <Field label="Date" error={err('createdAt')}>
                            <Popover open={dateOpen} onOpenChange={setDateOpen}>
                                <PopoverTrigger
                                    render={
                                        <Button
                                            type="button"
                                            variant="outline"
                                            className="w-full justify-between text-left font-normal"
                                        >
                                            {/* {format(v.createdAt, 'dd/MM/yyyy')} */}
                                            {v.createdAt.toISOString().split('T')[0]}
                                            <ChevronDownIcon data-icon="inline-end" />
                                        </Button>
                                    }
                                />
                                <PopoverContent className="w-auto p-0" align="start">
                                    <Calendar
                                        mode="single"
                                        captionLayout="dropdown"
                                        selected={v.createdAt}
                                        defaultMonth={v.createdAt}
                                        onSelect={(date) => {
                                            if (!date) return;
                                            const now = new Date();
                                            const utcDate = new Date(
                                                Date.UTC(
                                                    date.getFullYear(),
                                                    date.getMonth(),
                                                    date.getDate(),
                                                    now.getHours(),
                                                    now.getMinutes(),
                                                    now.getSeconds(),
                                                    now.getMilliseconds()
                                                )
                                            );
                                            set('createdAt', utcDate);
                                            setDateOpen(false);
                                        }}
                                    />
                                </PopoverContent>
                            </Popover>
                        </Field>

                        <div className="flex items-center justify-between">
                            <Label htmlFor="isFeatured">Featured</Label>
                            <Switch
                                id="isFeatured"
                                checked={v.isFeatured}
                                onCheckedChange={(checked) => set('isFeatured', checked)}
                            />
                        </div>

                        <div className="flex items-center justify-between">
                            <Label htmlFor="allowComments">Allow comments</Label>
                            <Switch
                                id="allowComments"
                                checked={v.allowComments}
                                onCheckedChange={(checked) => set('allowComments', checked)}
                            />
                        </div>

                        <p
                            className={
                                autosave.state === 'error'
                                    ? 'text-xs text-destructive'
                                    : 'text-xs text-muted-foreground'
                            }
                            aria-live="polite"
                        >
                            {autosaveLabel}
                        </p>

                        {state?.message && <p className="text-sm text-destructive">{state.message}</p>}

                        <div className="flex gap-2">
                            <Button
                                type="submit"
                                disabled={isPending || autosave.state === 'saving'}
                                className="flex-1"
                            >
                                {isPending ? 'Saving…' : submitLabel}
                            </Button>
                            <Button variant="outline" render={<Link href="/admin/posts" />} nativeButton={false}>
                                Cancel
                            </Button>
                        </div>
                    </Panel>

                    <Panel
                        title={isPost ? 'Categories' : 'Categories (optional)'}
                        action={<AddButton onClick={() => setCategoryDialogOpen(true)} />}
                    >
                        {categories.length === 0 ? (
                            <p className="text-sm text-muted-foreground">No categories yet.</p>
                        ) : (
                            <>
                                <ListSearch
                                    value={categoryQuery}
                                    onChange={setCategoryQuery}
                                    label="Search categories"
                                />
                                <div className="max-h-56 space-y-2 overflow-y-auto">
                                    {visibleCategories.length === 0 && (
                                        <p className="text-sm text-muted-foreground">No matching categories.</p>
                                    )}
                                    {visibleCategories.map((c) => (
                                        <div
                                            key={c.id}
                                            className="flex items-center gap-2"
                                            // while searching, a match can appear without its parent, so drop the indent
                                            style={{ paddingLeft: categoryQuery.trim() ? 0 : c.depth * 16 }}
                                        >
                                            <Checkbox
                                                id={`cat-${c.id}`}
                                                checked={v.categoryIds.includes(c.id)}
                                                onCheckedChange={() =>
                                                    set('categoryIds', toggleId(v.categoryIds, c.id))
                                                }
                                            />
                                            <Label htmlFor={`cat-${c.id}`} className="font-normal">
                                                {c.name}
                                            </Label>
                                        </div>
                                    ))}
                                </div>
                            </>
                        )}
                        {err('categoryIds') && <p className="text-xs text-destructive">{err('categoryIds')}</p>}
                    </Panel>

                    <Panel
                        title={isPost ? 'Tags' : 'Tags (optional)'}
                        action={<AddButton onClick={() => setTagDialogOpen(true)} />}
                    >
                        {tags.length === 0 ? (
                            <p className="text-sm text-muted-foreground">No tags yet.</p>
                        ) : (
                            <>
                                <ListSearch value={tagQuery} onChange={setTagQuery} label="Search tags" />
                                <div className="max-h-56 space-y-2 overflow-y-auto">
                                    {visibleTags.length === 0 && (
                                        <p className="text-sm text-muted-foreground">No matching tags.</p>
                                    )}
                                    {visibleTags.map((t) => (
                                        <div key={t.id} className="flex items-center gap-2">
                                            <Checkbox
                                                id={`tag-${t.id}`}
                                                checked={v.tagIds.includes(t.id)}
                                                onCheckedChange={() => set('tagIds', toggleId(v.tagIds, t.id))}
                                            />
                                            <Label htmlFor={`tag-${t.id}`} className="font-normal">
                                                {t.name}
                                            </Label>
                                        </div>
                                    ))}
                                </div>
                            </>
                        )}
                        {err('tagIds') && <p className="text-xs text-destructive">{err('tagIds')}</p>}
                    </Panel>

                    <Panel title="Authors" action={<AddButton onClick={() => setUserDialogOpen(true)} />}>
                        <ListSearch value={authorQuery} onChange={setAuthorQuery} label="Search authors" />
                        <div className="max-h-48 space-y-2 overflow-y-auto">
                            {visibleUsers.length === 0 && (
                                <p className="text-sm text-muted-foreground">No matching authors.</p>
                            )}
                            {visibleUsers.map((u) => {
                                const position = v.authorIds.indexOf(u.id); // position comes from the full selection, not the filtered list
                                return (
                                    <div key={u.id} className="flex items-center gap-2">
                                        <Checkbox
                                            id={`author-${u.id}`}
                                            checked={position !== -1}
                                            onCheckedChange={() => set('authorIds', toggleId(v.authorIds, u.id))}
                                        />
                                        <Label htmlFor={`author-${u.id}`} className="font-normal">
                                            {u.name}
                                        </Label>
                                        {position === 0 && <Badge variant="secondary">Primary</Badge>}
                                        {position > 0 && <Badge variant="outline">#{position + 1}</Badge>}
                                    </div>
                                );
                            })}
                        </div>
                        <p className="text-xs text-muted-foreground">
                            Byline follows the order you select. The first author is the primary author.
                        </p>
                    </Panel>

                    <Panel title="Featured image">
                        <FeaturedImageField media={featured} onChange={setFeatured} />
                        {err('imageId') && <p className="text-xs text-destructive">{err('imageId')}</p>}
                    </Panel>
                </aside>
            </form>

            {/* Outside the <form> so their own submit events never bubble into it */}
            <CategoryFormDialog
                open={categoryDialogOpen}
                onOpenChange={setCategoryDialogOpen}
                category={null}
                categories={categories}
                onSaved={handleCategorySaved}
            />

            <TagFormDialog
                open={tagDialogOpen}
                onOpenChange={setTagDialogOpen}
                tag={null}
                tags={tags}
                onSaved={handleTagSaved}
            />

            <UserFormDialog
                open={userDialogOpen}
                onOpenChange={setUserDialogOpen}
                user={null}
                currentUserId={currentUserId}
                onSaved={handleUserSaved}
            />
        </>
    );
}
