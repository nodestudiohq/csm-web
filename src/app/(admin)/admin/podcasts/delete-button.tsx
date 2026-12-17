'use client';

import { useTransition } from 'react';
import { Loader2, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { deletePodcast } from './actions';

export function DeleteButton({ id, title }: { id: number; title: string }) {
    const [pending, startTransition] = useTransition();

    function onClick() {
        if (!window.confirm(`Delete "${title}"? This cannot be undone.`)) return;
        startTransition(async () => {
            await deletePodcast(id);
        });
    }

    return (
        <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={`Delete ${title}`}
            title="Delete"
            className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
            disabled={pending}
            onClick={onClick}
        >
            {pending ? <Loader2 className="size-4 animate-spin" /> : <Trash2 className="size-4" />}
        </Button>
    );
}
