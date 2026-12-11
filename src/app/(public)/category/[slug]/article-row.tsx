import Link from 'next/link';
import { Article } from './actions';
import { CategoryMeta } from './category-meta';

export function ArticleRow({ a }: { a: Article }) {
    return (
        <li className="cm-border group relative border-b py-6 last:border-b-0">
            <p className="cm-brand-text text-sm font-semibold">{a.category.name}</p>
            <h3 className="mt-1 text-xl font-semibold leading-snug [font-family:var(--font-display)] md:text-2xl">
                <Link href={`/${a.slug}`} className="cm-focus after:absolute after:inset-0 group-hover:underline">
                    {a.title}
                </Link>
            </h3>
            <p className="cm-fg-2 mt-2 max-w-2xl">{a.excerpt}</p>
            <div className="mt-3">
                <CategoryMeta a={a} />
            </div>
        </li>
    );
}
