import { ArrowUpRight } from 'lucide-react';
import Link from 'next/link';

export function SectionHeading({ title, href, linkText }: { title: string; href?: string; linkText?: string }) {
    return (
        <div className="mb-6 flex items-end justify-between gap-4">
            <h2 className="text-2xl font-extrabold tracking-tight [font-family:var(--font-display)] md:text-3xl">
                {title}
            </h2>
            {href && (
                <Link href={href} className="cm-fg-2 cm-hover-brand inline-flex items-center gap-1 text-sm font-medium">
                    {linkText}
                    <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </Link>
            )}
        </div>
    );
}
