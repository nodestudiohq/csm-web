import { Clock } from 'lucide-react';
import { Article } from './actions';

const fmtDate = (iso: string) =>
    new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

export function CategoryMeta({ a, light = false }: { a: Article; light?: boolean }) {
    return (
        <div className={`flex flex-wrap items-center gap-x-4 gap-y-1 text-sm ${light ? 'text-white/75' : 'cm-muted'}`}>
            <span>
                By <span className={`font-medium ${light ? 'text-white' : 'cm-fg'}`}>{a.author.name}</span>
            </span>
            <span>{fmtDate(a.createdAt)}</span>
            <span className="inline-flex items-center gap-1">
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                {a.readMinutes} min read
            </span>
        </div>
    );
}
