export function AuthHeading({ title, description }: { title: string; description: string }) {
    return (
        <div className="mb-8">
            <h1 className="text-2xl font-semibold tracking-tight text-neutral-900 dark:text-neutral-50">{title}</h1>
            <p className="mt-2 text-sm leading-relaxed text-neutral-600 dark:text-neutral-400">{description}</p>
        </div>
    );
}
