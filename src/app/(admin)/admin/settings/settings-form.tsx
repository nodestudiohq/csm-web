'use client';

import { useState, type FormEvent, type ReactNode } from 'react';
import { CircleAlert, CircleCheck, LoaderCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import type { SettingsFormValues, SettingsValues } from '@/lib/settings/schema';
import { updateSettings } from './actions';

const toForm = (v: SettingsValues): SettingsFormValues => ({ ...v, postsPerPage: String(v.postsPerPage) });

type Result = { ok: boolean; message: string } | null;

export function SettingsForm({ initial }: { initial: SettingsValues }) {
    const [baseline, setBaseline] = useState<SettingsFormValues>(() => toForm(initial)); // last saved
    const [values, setValues] = useState<SettingsFormValues>(baseline);
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [result, setResult] = useState<Result>(null);
    const [pending, setPending] = useState(false);

    const dirty = JSON.stringify(values) !== JSON.stringify(baseline);

    function set<K extends keyof SettingsFormValues>(key: K, value: SettingsFormValues[K]) {
        setValues((v) => ({ ...v, [key]: value }));
        setErrors((e) => ({ ...e, [key]: '' }));
        setResult(null);
    }

    async function onSubmit(e: FormEvent<HTMLFormElement>) {
        e.preventDefault();
        if (pending || !dirty) return;

        setPending(true);
        setResult(null);
        setErrors({});

        try {
            const res = await updateSettings(values);
            if (res.ok) {
                const saved = toForm(res.values);
                setBaseline(saved);
                setValues(saved);
                setResult({ ok: true, message: res.message });
            } else {
                setErrors(res.fieldErrors ?? {});
                setResult({ ok: false, message: res.message });
            }
        } catch {
            setResult({ ok: false, message: 'Network error. Check your connection and try again.' });
        } finally {
            setPending(false);
        }
    }

    function discard() {
        setValues(baseline);
        setErrors({});
        setResult(null);
    }

    return (
        <form onSubmit={onSubmit} noValidate className="space-y-6">
            <Card>
                <CardHeader>
                    <CardTitle>General</CardTitle>
                    <CardDescription>Basic information about your site.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-5">
                    <Field id="siteTitle" label="Site title" error={errors.siteTitle}>
                        <Input
                            id="siteTitle"
                            value={values.siteTitle}
                            disabled={pending}
                            aria-invalid={!!errors.siteTitle}
                            onChange={(e) => set('siteTitle', e.target.value)}
                        />
                    </Field>

                    <Field
                        id="siteTagline"
                        label="Tagline"
                        hint="A short description shown under your site name."
                        error={errors.siteTagline}
                    >
                        <Input
                            id="siteTagline"
                            value={values.siteTagline}
                            disabled={pending}
                            aria-invalid={!!errors.siteTagline}
                            onChange={(e) => set('siteTagline', e.target.value)}
                        />
                    </Field>

                    <Field
                        id="contactEmail"
                        label="Contact email"
                        hint="Optional. Shown on your contact page."
                        error={errors.contactEmail}
                    >
                        <Input
                            id="contactEmail"
                            type="email"
                            value={values.contactEmail}
                            disabled={pending}
                            aria-invalid={!!errors.contactEmail}
                            onChange={(e) => set('contactEmail', e.target.value)}
                        />
                    </Field>
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle>Content</CardTitle>
                    <CardDescription>How posts and comments behave on your site.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-5">
                    <Field id="postsPerPage" label="Posts per page" error={errors.postsPerPage}>
                        <Input
                            id="postsPerPage"
                            type="number"
                            inputMode="numeric"
                            min={1}
                            max={50}
                            className="w-28"
                            value={values.postsPerPage}
                            disabled={pending}
                            aria-invalid={!!errors.postsPerPage}
                            onChange={(e) => set('postsPerPage', e.target.value)}
                        />
                    </Field>

                    <SwitchRow
                        id="allowComments"
                        label="Allow comments"
                        description="Visitors can comment on posts. You can still turn comments off per post."
                        checked={values.allowComments}
                        disabled={pending}
                        onChange={(v) => set('allowComments', v)}
                    />

                    <SwitchRow
                        id="moderateComments"
                        label="Moderate comments"
                        description="New comments stay pending until you approve them."
                        checked={values.moderateComments}
                        disabled={pending || !values.allowComments}
                        onChange={(v) => set('moderateComments', v)}
                    />
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle>SEO defaults</CardTitle>
                    <CardDescription>
                        Used when a post or page has no meta title or description of its own.
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-5">
                    <Field
                        id="defaultMetaTitle"
                        label="Default meta title"
                        error={errors.defaultMetaTitle}
                        counter={`${values.defaultMetaTitle.length}/60`}
                    >
                        <Input
                            id="defaultMetaTitle"
                            value={values.defaultMetaTitle}
                            disabled={pending}
                            aria-invalid={!!errors.defaultMetaTitle}
                            onChange={(e) => set('defaultMetaTitle', e.target.value)}
                        />
                    </Field>

                    <Field
                        id="defaultMetaDescription"
                        label="Default meta description"
                        error={errors.defaultMetaDescription}
                        counter={`${values.defaultMetaDescription.length}/160`}
                    >
                        <Textarea
                            id="defaultMetaDescription"
                            rows={3}
                            value={values.defaultMetaDescription}
                            disabled={pending}
                            aria-invalid={!!errors.defaultMetaDescription}
                            onChange={(e) => set('defaultMetaDescription', e.target.value)}
                        />
                    </Field>
                </CardContent>

                <CardFooter className="flex flex-wrap items-center gap-3 border-t pt-6">
                    {/* Status message: success or error */}
                    <div className="min-h-5 flex-1 text-sm" aria-live="polite">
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
                        {!result && dirty && <p className="text-muted-foreground">You have unsaved changes.</p>}
                    </div>

                    <Button type="button" variant="ghost" onClick={discard} disabled={!dirty || pending}>
                        Discard
                    </Button>
                    <Button type="submit" disabled={!dirty || pending}>
                        {pending && <LoaderCircle className="animate-spin" />}
                        {pending ? 'Saving…' : 'Save changes'}
                    </Button>
                </CardFooter>
            </Card>
        </form>
    );
}

function Field({
    id,
    label,
    hint,
    error,
    counter,
    children,
}: {
    id: string;
    label: string;
    hint?: string;
    error?: string;
    counter?: string;
    children: ReactNode;
}) {
    return (
        <div className="space-y-2">
            <div className="flex items-center justify-between">
                <Label htmlFor={id}>{label}</Label>
                {counter && <span className="text-xs tabular-nums text-muted-foreground">{counter}</span>}
            </div>
            {children}
            {hint && !error && <p className="text-xs text-muted-foreground">{hint}</p>}
            {error && <p className="text-xs text-destructive">{error}</p>}
        </div>
    );
}

function SwitchRow({
    id,
    label,
    description,
    checked,
    disabled,
    onChange,
}: {
    id: string;
    label: string;
    description: string;
    checked: boolean;
    disabled?: boolean;
    onChange: (value: boolean) => void;
}) {
    return (
        <div className="flex items-start justify-between gap-4">
            <div className="space-y-0.5">
                <Label htmlFor={id}>{label}</Label>
                <p className="text-xs text-muted-foreground">{description}</p>
            </div>
            <Switch id={id} checked={checked} disabled={disabled} onCheckedChange={onChange} />
        </div>
    );
}
