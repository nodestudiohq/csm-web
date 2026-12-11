import { Author } from '@/types/author.type';
import { Clock } from 'lucide-react';

const fmtDate = (iso: string) =>
    new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

export default function ArticleMeta({
    authors,
    createdAt,
    read,
    light = false,
}: {
    authors: Author[];
    createdAt: string;
    read: number;
    light?: boolean;
}) {
    return (
        <div className={`flex flex-wrap items-center gap-x-4 gap-y-1 text-sm ${light ? 'text-white/75' : 'cm-muted'}`}>
            <span className={`inline-flex items-center gap-2 font-medium ${light ? 'text-white' : 'cm-fg'}`}>
                {authors.map((author, index) => (
                    <span key={author.slug} className="inline-flex items-center gap-1.5">
                        {author.photo?.thumbnail || author.photo?.url ? (
                            <img
                                src={author.photo.thumbnail || author.photo.url}
                                alt={author.name}
                                className="h-6 w-6 rounded-full object-cover"
                            />
                        ) : null}

                        <span>{author.name}</span>

                        {index < authors.length - 1 && <span>,</span>}
                    </span>
                ))}
            </span>
            <span>{fmtDate(createdAt)}</span>
            <span className="inline-flex items-center gap-1">
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                {read} min read
            </span>
        </div>
    );
}
