import Image from 'next/image';

// const COVER: Record<string, string> = {
//     breaches: 'linear-gradient(140deg,#0B1626 0%,#3A1520 55%,#7A1F2B 100%)',
//     vulnerabilities: 'linear-gradient(140deg,#0B1626 0%,#3A230F 55%,#8A4A12 100%)',
//     'threat-intel': 'linear-gradient(140deg,#0B1626 0%,#15304F 55%,#2A5F94 100%)',
//     defence: 'linear-gradient(140deg,#0B1626 0%,#10383A 55%,#1F7A70 100%)',
//     policy: 'linear-gradient(140deg,#0B1626 0%,#2A284F 55%,#4C4890 100%)',
//     interviews: 'linear-gradient(140deg,#0B1626 0%,#262B36 55%,#566074 100%)',
// };

export const GRID = {
    backgroundImage:
        'linear-gradient(rgba(255,255,255,.07) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.07) 1px,transparent 1px)',
    backgroundSize: '32px 32px',
};

function Cover({ className = '' }: { className?: string }) {
    return (
        <div
            aria-hidden="true"
            className={`relative overflow-hidden ${className}`}
            style={{ background: 'linear-gradient(140deg,#0B1626 0%,#10383A 55%,#1F7A70 100%)' }}
        >
            <div className="absolute inset-0" style={GRID} />
        </div>
    );
}

export default function ArticleThumbnail({
    url,
    className,
    sizes = '(min-width: 640px) 240px, 100vw',
}: {
    url?: string;
    className?: string;
    sizes: string;
}) {
    if (!url) return <Cover className={className} />;
    return (
        <div className={`relative overflow-hidden ${className}`}>
            <Image src={url} alt="" fill sizes={sizes} className="object-cover" />
        </div>
    );
}
