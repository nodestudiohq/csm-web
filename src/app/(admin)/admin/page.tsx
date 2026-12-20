import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense, type ReactNode } from 'react';
import {
    Activity,
    ArrowUpRight,
    Eye,
    FileText,
    Globe,
    Mic,
    MessageSquare,
    Monitor,
    Smartphone,
    Tablet,
    TrendingDown,
    TrendingUp,
    Users,
    type LucideIcon,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { getDashboard, type Dashboard, type Point, type Ranked } from './actions';
import { parseRange, RANGES } from './range';

export const metadata: Metadata = { title: 'Dashboard', robots: { index: false } };

type Props = { searchParams: Promise<{ range?: string }> };

const nf = new Intl.NumberFormat('en-US');
const compact = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 });

function ago(d: Date) {
    const s = Math.max(1, Math.round((Date.now() - d.getTime()) / 1000));
    if (s < 60) return `${s}s ago`;
    const m = Math.round(s / 60);
    if (m < 60) return `${m}m ago`;
    const h = Math.round(m / 60);
    if (h < 24) return `${h}h ago`;
    return `${Math.round(h / 24)}d ago`;
}

const shortDay = (iso: string) =>
    new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });

const flag = (cc: string) =>
    /^[A-Z]{2}$/.test(cc) ? String.fromCodePoint(...[...cc].map((c) => 127397 + c.charCodeAt(0))) : '🌐';

function countryName(cc: string) {
    try {
        return new Intl.DisplayNames(['en'], { type: 'region' }).of(cc) ?? cc;
    } catch {
        return cc;
    }
}

/* ------------------------------ page ------------------------------ */

export default function Page({ searchParams }: Props) {
    return (
        <Suspense fallback={<DashboardSkeleton />}>
            <DashboardContent searchParams={searchParams} />
        </Suspense>
    );
}

async function DashboardContent({ searchParams }: Props) {
    const range = parseRange((await searchParams).range);
    const d = await getDashboard(range);
    const s = d.stats;

    return (
        <div className="mx-auto w-full max-w-7xl space-y-6 p-6">
            {/* Header */}
            <div className="flex flex-wrap items-end justify-between gap-4">
                <div className="space-y-1">
                    <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
                    <p className="text-sm text-muted-foreground">Traffic, content and activity at a glance.</p>
                </div>

                <nav aria-label="Date range" className="inline-flex gap-1 rounded-lg bg-muted p-1">
                    {RANGES.map((r) => (
                        <Link
                            key={r}
                            href={`/admin?range=${r}`}
                            aria-current={r === range ? 'page' : undefined}
                            className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                                r === range ? 'bg-background shadow-sm' : 'text-muted-foreground hover:text-foreground'
                            }`}
                        >
                            {r} days
                        </Link>
                    ))}
                </nav>
            </div>

            {/* Stat cards */}
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <Stat
                    icon={Eye}
                    label="Page views"
                    value={compact.format(s.views)}
                    sub={`${nf.format(s.todayViews)} today`}
                    change={s.change}
                />
                <Stat
                    icon={Users}
                    label="Visitors"
                    value={compact.format(s.visitors)}
                    sub={
                        <span className="inline-flex items-center gap-1.5">
                            <span className="relative flex size-2">
                                <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-500 opacity-75" />
                                <span className="relative inline-flex size-2 rounded-full bg-emerald-500" />
                            </span>
                            {s.live} online now
                        </span>
                    }
                />
                <Stat
                    icon={FileText}
                    label="Published posts"
                    value={nf.format(s.publishedPosts)}
                    sub={`${s.draftPosts} drafts · ${s.pages} pages`}
                    href="/admin/posts"
                />
                <Stat
                    icon={MessageSquare}
                    label="Pending comments"
                    value={nf.format(s.pendingComments)}
                    sub={`${s.approvedComments} approved · ${s.spamComments} spam`}
                    href="/admin/comments"
                    highlight={s.pendingComments > 0}
                />
            </div>

            {/* Traffic + breakdowns */}
            <div className="grid gap-6 lg:grid-cols-3">
                <Card title="Traffic" className="lg:col-span-2" right={<Legend />}>
                    {s.views === 0 ? (
                        <Empty text="No visits recorded in this period yet." />
                    ) : (
                        <TrafficChart series={d.series} />
                    )}
                </Card>

                <Card title="Top pages">
                    {d.topPages.length === 0 ? <Empty text="No data yet." /> : <BarList rows={d.topPages} mono />}
                </Card>
            </div>

            <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-4">
                <Card title="Countries">
                    {d.countries.length === 0 ? (
                        <Empty text="No geo data." />
                    ) : (
                        <BarList
                            rows={d.countries.map((c) => ({
                                ...c,
                                label: `${flag(c.label)}  ${countryName(c.label)}`,
                            }))}
                        />
                    )}
                </Card>
                <Card title="Referrers">
                    {d.referrers.length === 0 ? (
                        <Empty text="No external referrers." />
                    ) : (
                        <BarList rows={d.referrers} />
                    )}
                </Card>
                <Card title="Devices">
                    {d.devices.length === 0 ? <Empty text="No data." /> : <Devices rows={d.devices} />}
                </Card>
                <Card title="Browsers">
                    {d.browsers.length === 0 ? <Empty text="No data." /> : <BarList rows={d.browsers} />}
                </Card>
            </div>

            {/* Content overview */}
            <div className="grid gap-4 sm:grid-cols-3 xl:grid-cols-6">
                <Mini icon={Mic} label="Podcasts" value={d.stats.podcasts} href="/admin/podcasts" />
                <Mini icon={Users} label="Users" value={d.stats.users} href="/admin/users" />
                <Mini icon={Globe} label="Categories" value={d.stats.categories} href="/admin/categories" />
                <Mini icon={FileText} label="Tags" value={d.stats.tags} href="/admin/tags" />
                <Mini icon={Activity} label="Media files" value={d.stats.media} href="/admin/media" />
                <Mini
                    icon={MessageSquare}
                    label="Comments"
                    value={s.approvedComments + s.pendingComments}
                    href="/admin/comments"
                />
            </div>

            {/* Activity */}
            <div className="grid gap-6 lg:grid-cols-3">
                <Card title="Recent posts" className="lg:col-span-2" right={<ViewAll href="/admin/posts" />} flush>
                    <RecentPosts rows={d.recentPosts} />
                </Card>

                <Card title="Pending comments" right={<ViewAll href="/admin/comments" />} flush>
                    <PendingComments rows={d.pendingComments} />
                </Card>
            </div>

            <Card title="Recent activity" flush>
                <ActivityList rows={d.activity} />
            </Card>
        </div>
    );
}

/* --------------------------- building blocks --------------------------- */

function Card({
    title,
    right,
    children,
    className = '',
    flush = false,
}: {
    title: string;
    right?: ReactNode;
    children: ReactNode;
    className?: string;
    flush?: boolean;
}) {
    return (
        <section className={`overflow-hidden rounded-xl border bg-card shadow-sm ${className}`}>
            <div className="flex items-center justify-between gap-3 px-5 pt-4 pb-3">
                <h2 className="text-sm font-semibold">{title}</h2>
                {right}
            </div>
            <div className={flush ? '' : 'px-5 pb-5'}>{children}</div>
        </section>
    );
}

function ViewAll({ href }: { href: string }) {
    return (
        <Link
            href={href}
            className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
            View all
            <ArrowUpRight className="size-3.5" />
        </Link>
    );
}

function Empty({ text }: { text: string }) {
    return <p className="py-10 text-center text-sm text-muted-foreground">{text}</p>;
}

function Stat({
    icon: Icon,
    label,
    value,
    sub,
    change,
    href,
    highlight,
}: {
    icon: LucideIcon;
    label: string;
    value: string;
    sub?: ReactNode;
    change?: number | null;
    href?: string;
    highlight?: boolean;
}) {
    const body = (
        <div
            className={`h-full rounded-xl border bg-card p-5 shadow-sm transition-shadow ${
                href ? 'hover:shadow-md' : ''
            } ${highlight ? 'border-amber-500/50' : ''}`}
        >
            <div className="flex items-center justify-between">
                <p className="text-sm text-muted-foreground">{label}</p>
                <span
                    className={`grid size-9 place-items-center rounded-lg ${
                        highlight ? 'bg-amber-500/15 text-amber-600' : 'bg-muted text-muted-foreground'
                    }`}
                >
                    <Icon className="size-4" />
                </span>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
                <p className="text-3xl font-semibold tracking-tight tabular-nums">{value}</p>
                {change !== undefined && change !== null && (
                    <span
                        className={`inline-flex items-center gap-0.5 text-xs font-medium ${
                            change >= 0 ? 'text-emerald-600' : 'text-red-500'
                        }`}
                    >
                        {change >= 0 ? <TrendingUp className="size-3.5" /> : <TrendingDown className="size-3.5" />}
                        {Math.abs(change)}%
                    </span>
                )}
            </div>
            {sub && <p className="mt-1 text-xs text-muted-foreground">{sub}</p>}
        </div>
    );
    return href ? (
        <Link href={href} className="block">
            {body}
        </Link>
    ) : (
        body
    );
}

function Mini({ icon: Icon, label, value, href }: { icon: LucideIcon; label: string; value: number; href: string }) {
    return (
        <Link
            href={href}
            className="flex items-center gap-3 rounded-xl border bg-card p-4 shadow-sm transition-shadow hover:shadow-md"
        >
            <span className="grid size-9 place-items-center rounded-lg bg-muted text-muted-foreground">
                <Icon className="size-4" />
            </span>
            <div>
                <p className="text-lg leading-none font-semibold tabular-nums">{nf.format(value)}</p>
                <p className="mt-1 text-xs text-muted-foreground">{label}</p>
            </div>
        </Link>
    );
}

function Legend() {
    return (
        <div className="flex items-center gap-4 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
                <span className="size-2 rounded-full bg-primary" /> Views
            </span>
            <span className="inline-flex items-center gap-1.5">
                <span className="size-2 rounded-full bg-emerald-500" /> Visitors
            </span>
        </div>
    );
}

/* ------------------------------ charts ------------------------------ */

function TrafficChart({ series }: { series: Point[] }) {
    const W = 720;
    const H = 220;
    const n = series.length;
    const max = Math.max(1, ...series.map((p) => p.views));
    const x = (i: number) => (n === 1 ? W / 2 : (i / (n - 1)) * W);
    const y = (v: number) => H - (v / max) * (H - 8) - 4;

    const line = (key: 'views' | 'visitors') =>
        series.map((p, i) => `${i === 0 ? 'M' : 'L'}${x(i).toFixed(1)} ${y(p[key]).toFixed(1)}`).join(' ');
    const area = `${line('views')} L${W} ${H} L0 ${H} Z`;
    const col = W / n;

    return (
        <div>
            <div className="relative">
                <span className="absolute top-0 left-0 text-[10px] text-muted-foreground tabular-nums">
                    {nf.format(max)}
                </span>
                <svg
                    viewBox={`0 0 ${W} ${H}`}
                    preserveAspectRatio="none"
                    role="img"
                    aria-label="Page views and visitors per day"
                    className="h-56 w-full overflow-visible"
                >
                    {[0.25, 0.5, 0.75].map((f) => (
                        <line
                            key={f}
                            x1="0"
                            x2={W}
                            y1={H * f}
                            y2={H * f}
                            className="stroke-border"
                            strokeDasharray="4 4"
                            vectorEffect="non-scaling-stroke"
                        />
                    ))}
                    <path d={area} className="fill-primary/10" />
                    <path
                        d={line('views')}
                        fill="none"
                        className="stroke-primary"
                        strokeWidth="2"
                        strokeLinejoin="round"
                        vectorEffect="non-scaling-stroke"
                    />
                    <path
                        d={line('visitors')}
                        fill="none"
                        className="stroke-emerald-500"
                        strokeWidth="2"
                        strokeLinejoin="round"
                        vectorEffect="non-scaling-stroke"
                    />
                    {/* hover targets with native tooltips */}
                    {series.map((p, i) => (
                        <rect key={p.day} x={x(i) - col / 2} y="0" width={col} height={H} fill="transparent">
                            <title>{`${shortDay(p.day)}: ${nf.format(p.views)} views, ${nf.format(p.visitors)} visitors`}</title>
                        </rect>
                    ))}
                </svg>
            </div>
            <div className="mt-2 flex justify-between text-xs text-muted-foreground">
                <span>{shortDay(series[0].day)}</span>
                <span>{shortDay(series[Math.floor(n / 2)].day)}</span>
                <span>{shortDay(series[n - 1].day)}</span>
            </div>
        </div>
    );
}

function BarList({ rows, mono = false }: { rows: Ranked[]; mono?: boolean }) {
    const max = Math.max(1, ...rows.map((r) => r.count));
    return (
        <ul className="space-y-3">
            {rows.map((r) => (
                <li key={r.label}>
                    <div className="flex items-center justify-between gap-3 text-sm">
                        <span className={`truncate ${mono ? 'font-mono text-xs' : ''}`} title={r.label}>
                            {r.label}
                        </span>
                        <span className="shrink-0 text-muted-foreground tabular-nums">{nf.format(r.count)}</span>
                    </div>
                    <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-muted">
                        <div
                            className="h-full rounded-full bg-primary/70"
                            style={{ width: `${(r.count / max) * 100}%` }}
                        />
                    </div>
                </li>
            ))}
        </ul>
    );
}

const DEVICE_ICON: Record<string, LucideIcon> = { DESKTOP: Monitor, MOBILE: Smartphone, TABLET: Tablet };

function Devices({ rows }: { rows: Ranked[] }) {
    const total = rows.reduce((s, r) => s + r.count, 0) || 1;
    return (
        <ul className="space-y-4">
            {rows.map((r) => {
                const Icon = DEVICE_ICON[r.label] ?? Globe;
                const pct = Math.round((r.count / total) * 100);
                return (
                    <li key={r.label} className="flex items-center gap-3">
                        <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-muted text-muted-foreground">
                            <Icon className="size-4" />
                        </span>
                        <div className="min-w-0 flex-1">
                            <div className="flex justify-between text-sm">
                                <span className="capitalize">{r.label.toLowerCase()}</span>
                                <span className="text-muted-foreground tabular-nums">{pct}%</span>
                            </div>
                            <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-muted">
                                <div className="h-full rounded-full bg-primary/70" style={{ width: `${pct}%` }} />
                            </div>
                        </div>
                    </li>
                );
            })}
        </ul>
    );
}

/* ------------------------------ lists ------------------------------ */

const STATUS_VARIANT = { PUBLISHED: 'default', DRAFT: 'secondary', DELETED: 'destructive' } as const;

function RecentPosts({ rows }: { rows: Dashboard['recentPosts'] }) {
    if (rows.length === 0) return <Empty text="No posts yet." />;
    return (
        <ul className="divide-y">
            {rows.map((p) => (
                <li key={p.id}>
                    <Link
                        href={`/admin/posts/${p.id}`}
                        className="flex items-center justify-between gap-4 px-5 py-3 transition-colors hover:bg-muted/50"
                    >
                        <div className="min-w-0">
                            <p className="truncate text-sm font-medium">{p.title}</p>
                            <p className="mt-0.5 text-xs text-muted-foreground">
                                {p.owner.name} · {p.type === 'PAGE' ? 'Page' : 'Post'} · {ago(p.updatedAt)}
                            </p>
                        </div>
                        <Badge variant={STATUS_VARIANT[p.status]} className="shrink-0 capitalize">
                            {p.status.toLowerCase()}
                        </Badge>
                    </Link>
                </li>
            ))}
        </ul>
    );
}

function PendingComments({ rows }: { rows: Dashboard['pendingComments'] }) {
    if (rows.length === 0) return <Empty text="Nothing waiting for review." />;
    return (
        <ul className="divide-y">
            {rows.map((c) => (
                <li key={c.id}>
                    <Link href="/admin/comments" className="block px-5 py-3 transition-colors hover:bg-muted/50">
                        <p className="text-sm font-medium">
                            {c.authorName}{' '}
                            <span className="font-normal text-muted-foreground">· {ago(c.createdAt)}</span>
                        </p>
                        <p className="mt-0.5 line-clamp-2 text-sm wrap-break-word text-muted-foreground">{c.content}</p>
                        <p className="mt-1 truncate text-xs text-muted-foreground">on {c.post.title}</p>
                    </Link>
                </li>
            ))}
        </ul>
    );
}

function ActivityList({ rows }: { rows: Dashboard['activity'] }) {
    if (rows.length === 0) return <Empty text="No activity yet." />;
    return (
        <ul className="divide-y">
            {rows.map((a) => (
                <li key={a.id} className="flex items-center gap-3 px-5 py-3">
                    <Badge variant="outline" className="w-16 shrink-0 justify-center text-[10px]">
                        {a.type}
                    </Badge>
                    <p className="min-w-0 flex-1 truncate text-sm">
                        {a.user?.name && <span className="font-medium">{a.user.name} </span>}
                        <span className="text-muted-foreground">{a.message}</span>
                    </p>
                    <time className="shrink-0 text-xs text-muted-foreground">{ago(a.createdAt)}</time>
                </li>
            ))}
        </ul>
    );
}

/* ----------------------------- skeleton ----------------------------- */

function DashboardSkeleton() {
    const bar = 'animate-pulse rounded-xl bg-muted/60';
    return (
        <div aria-busy="true" className="mx-auto w-full max-w-7xl space-y-6 p-6">
            <div className={`${bar} h-12 w-64`} />
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {Array.from({ length: 4 }).map((_, i) => (
                    <div key={i} className={`${bar} h-32`} />
                ))}
            </div>
            <div className="grid gap-6 lg:grid-cols-3">
                <div className={`${bar} h-80 lg:col-span-2`} />
                <div className={`${bar} h-80`} />
            </div>
            <div className={`${bar} h-64`} />
        </div>
    );
}
