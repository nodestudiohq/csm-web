'use client';

import { useEffect, useRef, useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
    ChevronLeft,
    ChevronRight,
    CircleAlert,
    CircleCheck,
    LoaderCircle,
    MoreHorizontal,
    Plus,
    Search,
    UserX,
    X,
} from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import {
    ROLES,
    ROLE_LABEL,
    type UserOption,
    type UserResult,
    type UserRole,
    type UserRow,
    type UserStatus,
} from '@/lib/users/schema';
import { unlockUser } from './actions';
import { DeleteUserDialog } from './delete-user-dialog';
import { ResetPasswordDialog } from './reset-password-dialog';
import { UserFormDialog } from './user-form-dialog';
import { UserPhotoDialog } from './user-photo-dialog';

const BASE = '/admin/users';
// Fixed locale + zone so server and browser print the same text
const dateFormat = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeZone: 'UTC' });

const STATUS: Record<UserStatus, { label: string; dot: string }> = {
    active: { label: 'Active', dot: 'bg-green-500' },
    locked: { label: 'Locked', dot: 'bg-amber-500' },
};

type Props = {
    users: UserRow[];
    total: number;
    page: number;
    pages: number;
    q: string;
    role: UserRole | 'all';
    currentUserId: number;
    options: UserOption[];
};

export function UsersManager({ users, total, page, pages, q, role, currentUserId, options }: Props) {
    const router = useRouter();
    const [search, setSearch] = useState(q);
    const [isPending, startTransition] = useTransition();
    const mounted = useRef(false);

    const [banner, setBanner] = useState<{ ok: boolean; message: string } | null>(null);
    const [busyId, setBusyId] = useState<number | null>(null);

    // `target` stays set while a dialog animates closed, `open` controls visibility
    const [formOpen, setFormOpen] = useState(false);
    const [formTarget, setFormTarget] = useState<UserRow | null>(null);
    const [uploadOpen, setUploadOpen] = useState(false);
    const [uploadTarget, setUploadTarget] = useState<UserRow | null>(null);
    const [resetOpen, setResetOpen] = useState(false);
    const [resetTarget, setResetTarget] = useState<UserRow | null>(null);
    const [deleteOpen, setDeleteOpen] = useState(false);
    const [deleteTarget, setDeleteTarget] = useState<UserRow | null>(null);

    function href(next: { q?: string; role?: UserRole | 'all'; page?: number }) {
        const params = new URLSearchParams();
        const nq = next.q ?? q;
        const nr = next.role ?? role;
        if (nq) params.set('q', nq);
        if (nr !== 'all') params.set('role', nr);
        if (next.page && next.page > 1) params.set('page', String(next.page));
        const qs = params.toString();
        return qs ? `${BASE}?${qs}` : BASE;
    }

    // Search as you type, after a short pause (always back to page 1)
    useEffect(() => {
        if (!mounted.current) {
            mounted.current = true;
            return;
        }
        const t = setTimeout(() => startTransition(() => router.replace(href({ q: search.trim() }))), 400);
        return () => clearTimeout(t);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [search]);

    useEffect(() => {
        if (!banner?.ok) return; // errors stay until dismissed
        const t = setTimeout(() => setBanner(null), 5000);
        return () => clearTimeout(t);
    }, [banner]);

    async function run(id: number, fn: () => Promise<UserResult>) {
        setBusyId(id);
        setBanner(null);
        try {
            const res = await fn();
            setBanner({ ok: res.ok, message: res.message });
        } catch {
            setBanner({ ok: false, message: 'Something went wrong. Please try again.' });
        } finally {
            setBusyId(null);
        }
    }

    const done = (message: string) => setBanner({ ok: true, message });

    return (
        <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-3">
                <div className="relative w-full sm:w-72">
                    <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search name or email…"
                        aria-label="Search users"
                        className="pl-8"
                    />
                </div>

                <div className="flex gap-1" role="group" aria-label="Filter by role">
                    {(['all', ...ROLES] as const).map((r) => (
                        <Button
                            key={r}
                            size="sm"
                            variant={role === r ? 'default' : 'outline'}
                            aria-pressed={role === r}
                            onClick={() => startTransition(() => router.replace(href({ role: r })))}
                        >
                            {r === 'all' ? 'All' : ROLE_LABEL[r]}
                        </Button>
                    ))}
                </div>

                {isPending && (
                    <LoaderCircle className="size-4 animate-spin text-muted-foreground" aria-label="Loading" />
                )}

                <Button
                    className="ml-auto"
                    onClick={() => {
                        setFormTarget(null);
                        setFormOpen(true);
                    }}
                >
                    <Plus /> New user
                </Button>
            </div>

            {banner && (
                <div
                    role={banner.ok ? 'status' : 'alert'}
                    className={`flex items-center gap-2 rounded-lg border px-3 py-2.5 text-sm ${
                        banner.ok
                            ? 'border-green-200 bg-green-50 text-green-800 dark:border-green-900 dark:bg-green-950 dark:text-green-300'
                            : 'border-red-200 bg-red-50 text-red-800 dark:border-red-900 dark:bg-red-950 dark:text-red-300'
                    }`}
                >
                    {banner.ok ? (
                        <CircleCheck className="size-4 shrink-0" />
                    ) : (
                        <CircleAlert className="size-4 shrink-0" />
                    )}
                    <span className="flex-1">{banner.message}</span>
                    <button
                        onClick={() => setBanner(null)}
                        aria-label="Dismiss"
                        className="opacity-70 hover:opacity-100"
                    >
                        <X className="size-4" />
                    </button>
                </div>
            )}

            {users.length === 0 ? (
                <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed py-16 text-center">
                    <UserX className="size-8 text-muted-foreground" />
                    <p className="font-medium">No users match your search</p>
                </div>
            ) : (
                <div className="rounded-xl border">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>User</TableHead>
                                <TableHead>Role</TableHead>
                                <TableHead className="hidden sm:table-cell">Status</TableHead>
                                <TableHead className="hidden text-right md:table-cell">Posts</TableHead>
                                <TableHead className="hidden lg:table-cell">Last sign-in</TableHead>
                                <TableHead className="w-12">
                                    <span className="sr-only">Actions</span>
                                </TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {users.map((u) => {
                                const isSelf = u.id === currentUserId;
                                const busy = busyId === u.id;
                                const status = STATUS[u.status];
                                return (
                                    <TableRow key={u.id}>
                                        <TableCell>
                                            <div className="flex items-center gap-3">
                                                <Avatar className="size-9">
                                                    <AvatarImage src={u.photo ?? undefined} alt="" />
                                                    <AvatarFallback>{u.name.charAt(0).toUpperCase()}</AvatarFallback>
                                                </Avatar>
                                                <div className="min-w-0">
                                                    <p className="truncate font-medium">
                                                        {u.name}
                                                        {isSelf && (
                                                            <span className="ml-2 text-xs font-normal text-muted-foreground">
                                                                (you)
                                                            </span>
                                                        )}
                                                    </p>
                                                    <p className="truncate text-xs text-muted-foreground">{u.email}</p>
                                                </div>
                                            </div>
                                        </TableCell>
                                        <TableCell>
                                            <span className="rounded-md bg-muted px-2 py-0.5 text-xs font-medium">
                                                {ROLE_LABEL[u.role]}
                                            </span>
                                        </TableCell>
                                        <TableCell className="hidden sm:table-cell">
                                            <span className="inline-flex items-center gap-2 text-sm">
                                                <span
                                                    className={`size-2 rounded-full ${status.dot}`}
                                                    aria-hidden="true"
                                                />
                                                {status.label}
                                            </span>
                                        </TableCell>
                                        <TableCell className="hidden text-right tabular-nums md:table-cell">
                                            {u.postCount}
                                        </TableCell>
                                        <TableCell className="hidden text-sm text-muted-foreground lg:table-cell">
                                            {u.lastLogin ? dateFormat.format(new Date(u.lastLogin)) : 'Never'}
                                        </TableCell>
                                        <TableCell>
                                            <DropdownMenu>
                                                <DropdownMenuTrigger
                                                    render={
                                                        <Button
                                                            variant="ghost"
                                                            size="icon"
                                                            aria-label={`Actions for ${u.name}`}
                                                            disabled={busy}
                                                        />
                                                    }
                                                >
                                                    {busy ? (
                                                        <LoaderCircle className="animate-spin" />
                                                    ) : (
                                                        <MoreHorizontal />
                                                    )}
                                                </DropdownMenuTrigger>
                                                <DropdownMenuContent align="end" className="min-w-44">
                                                    <DropdownMenuItem
                                                        onClick={() => {
                                                            setFormTarget(u);
                                                            setFormOpen(true);
                                                        }}
                                                    >
                                                        Edit
                                                    </DropdownMenuItem>

                                                    <DropdownMenuItem
                                                        onClick={() => {
                                                            setUploadTarget(u);
                                                            setUploadOpen(true);
                                                        }}
                                                    >
                                                        Update photo
                                                    </DropdownMenuItem>

                                                    <DropdownMenuItem
                                                        onClick={() => {
                                                            setResetTarget(u);
                                                            setResetOpen(true);
                                                        }}
                                                    >
                                                        Reset password
                                                    </DropdownMenuItem>
                                                    {u.status === 'locked' && (
                                                        <DropdownMenuItem
                                                            onClick={() => run(u.id, () => unlockUser(u.id))}
                                                        >
                                                            Unlock
                                                        </DropdownMenuItem>
                                                    )}
                                                    <DropdownMenuSeparator />
                                                    <DropdownMenuItem
                                                        variant="destructive"
                                                        disabled={isSelf}
                                                        onClick={() => {
                                                            setDeleteTarget(u);
                                                            setDeleteOpen(true);
                                                        }}
                                                    >
                                                        Delete
                                                    </DropdownMenuItem>
                                                </DropdownMenuContent>
                                            </DropdownMenu>
                                        </TableCell>
                                    </TableRow>
                                );
                            })}
                        </TableBody>
                    </Table>
                </div>
            )}

            <div className="flex items-center justify-between">
                <p className="text-sm text-muted-foreground">
                    {total.toLocaleString()} user{total === 1 ? '' : 's'}
                    {pages > 1 && ` · Page ${page} of ${pages}`}
                </p>
                {pages > 1 && (
                    <nav aria-label="Pagination" className="flex gap-2">
                        {page > 1 ? (
                            <Button
                                variant="outline"
                                size="sm"
                                nativeButton={false}
                                render={<Link href={href({ page: page - 1 })} />}
                            >
                                <ChevronLeft /> Previous
                            </Button>
                        ) : (
                            <Button variant="outline" size="sm" disabled>
                                <ChevronLeft /> Previous
                            </Button>
                        )}
                        {page < pages ? (
                            <Button
                                variant="outline"
                                size="sm"
                                nativeButton={false}
                                render={<Link href={href({ page: page + 1 })} />}
                            >
                                Next <ChevronRight />
                            </Button>
                        ) : (
                            <Button variant="outline" size="sm" disabled>
                                Next <ChevronRight />
                            </Button>
                        )}
                    </nav>
                )}
            </div>

            <UserFormDialog
                open={formOpen}
                onOpenChange={setFormOpen}
                user={formTarget}
                currentUserId={currentUserId}
                onSaved={(message) => {
                    setFormOpen(false);
                    done(message);
                }}
            />
            {/* Photo Upload */}
            <UserPhotoDialog
                open={uploadOpen}
                onOpenChange={setUploadOpen}
                user={uploadTarget}
                onSaved={(message) => {
                    setUploadOpen(false);
                    done(message);
                }}
            />
            <ResetPasswordDialog
                open={resetOpen}
                onOpenChange={setResetOpen}
                user={resetTarget}
                onDone={(message) => {
                    setResetOpen(false);
                    done(message);
                }}
            />
            <DeleteUserDialog
                open={deleteOpen}
                onOpenChange={setDeleteOpen}
                user={deleteTarget}
                options={options}
                onDeleted={(message) => {
                    setDeleteOpen(false);
                    done(message);
                }}
            />
        </div>
    );
}
