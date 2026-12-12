/*
  Users (admin). Search, role and status filters and the page live in the URL. Roles editor =
  PUT /users/:id/roles (replaces the set, at least one); status = PATCH /users/:id/status
  (deactivating signs the user out everywhere). Both are disabled on the admin's own row.
*/
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Loader2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router';
import { toast } from 'sonner';

import { usersApi } from '@/api/endpoints';
import type { RoleName, User, UserListParams } from '@/api/types';
import { useAuth } from '@/auth/auth-context';
import { Pager } from '@/components/pager';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { errorMessage } from '@/lib/errors';
import { formatDate } from '@/lib/money';
import { queryKeys } from '@/lib/query';
import { cn } from '@/lib/utils';

const LIMIT = 20;
const ROLES: RoleName[] = ['customer', 'seller', 'admin'];
const ROLE_LABEL: Record<RoleName, string> = {
  customer: 'Customer',
  seller: 'Seller',
  admin: 'Admin',
};
const ANY = 'any';

function readParams(p: URLSearchParams): UserListParams {
  const role = p.get('role');
  const status = p.get('status');
  return {
    page: Math.max(1, Number(p.get('page')) || 1),
    limit: LIMIT,
    ...(p.get('search') && { search: p.get('search') ?? '' }),
    ...(role && (ROLES as string[]).includes(role) && { role: role as RoleName }),
    ...(status === 'active' && { isActive: true }),
    ...(status === 'inactive' && { isActive: false }),
  };
}

function useUserMutations() {
  const queryClient = useQueryClient();
  const done = (user: User) => {
    queryClient.setQueryData(queryKeys.user(user.id), user);
    void queryClient.invalidateQueries({ queryKey: ['users', 'list'] });
  };
  return {
    roles: useMutation({
      mutationFn: ({ id, roles }: { id: string; roles: RoleName[] }) =>
        usersApi.setRoles(id, roles),
      onSuccess: (u) => {
        done(u);
        toast.success(`${u.name} is now ${u.roles.map((r) => ROLE_LABEL[r]).join(', ')}`);
      },
    }),
    status: useMutation({
      mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
        usersApi.setStatus(id, isActive),
      onSuccess: (u) => {
        done(u);
        toast.success(u.isActive ? `${u.name} can sign in again` : `${u.name} is deactivated`);
      },
    }),
  };
}

export default function AdminUsersPage() {
  const [params, setParams] = useSearchParams();
  const query = readParams(params);
  const [search, setSearch] = useState(params.get('search') ?? '');
  const debounced = useDebouncedValue(search.trim(), 300);
  const users = useQuery({
    queryKey: queryKeys.users(query),
    queryFn: ({ signal }) => usersApi.list(query, signal),
    placeholderData: keepPreviousData,
  });
  const m = useUserMutations();

  useEffect(() => {
    document.title = 'Users · Bazario';
  }, []);

  // Debounced search → URL, page back to 1.
  useEffect(() => {
    if ((params.get('search') ?? '') === debounced) return;
    const next = new URLSearchParams(params);
    if (debounced) next.set('search', debounced);
    else next.delete('search');
    next.delete('page');
    setParams(next, { replace: true });
  }, [debounced, params, setParams]);

  const setFilter = (key: 'role' | 'status', value: string) => {
    const next = new URLSearchParams(params);
    if (value === ANY) next.delete(key);
    else next.set(key, value);
    next.delete('page');
    setParams(next);
  };

  return (
    <div className="grid gap-8">
      <div>
        <h1 className="type-h3">Users</h1>
        <p className="mt-2 text-sm text-ink-muted" aria-live="polite">
          {users.data ? `${users.data.meta.total} users` : 'Loading…'}
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-[1fr_11rem_11rem]">
        <div className="grid gap-1.5">
          <Label htmlFor="user-search">Search users</Label>
          <Input
            id="user-search"
            type="search"
            placeholder="Name or email"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
            }}
          />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="user-role">Role</Label>
          <Select
            value={params.get('role') ?? ANY}
            onValueChange={(v) => {
              setFilter('role', v);
            }}
          >
            <SelectTrigger id="user-role" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ANY}>Any role</SelectItem>
              {ROLES.map((r) => (
                <SelectItem key={r} value={r}>
                  {ROLE_LABEL[r]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="user-status">Status</Label>
          <Select
            value={params.get('status') ?? ANY}
            onValueChange={(v) => {
              setFilter('status', v);
            }}
          >
            <SelectTrigger id="user-status" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ANY}>Any status</SelectItem>
              <SelectItem value="active">Active</SelectItem>
              <SelectItem value="inactive">Deactivated</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {users.isPending ? (
        <div className="grid gap-3">
          {Array.from({ length: 5 }, (_, i) => (
            <Skeleton key={i} className="h-16" />
          ))}
        </div>
      ) : users.isError ? (
        <p role="alert" className="text-sm text-destructive">
          {errorMessage(users.error)}
        </p>
      ) : users.data.data.length === 0 ? (
        <p className="rounded-sm border border-dashed p-10 text-center text-ink-muted">
          No users match these filters.
        </p>
      ) : (
        <>
          <ul role="list" aria-label="Users" className="border-t">
            {users.data.data.map((u) => (
              <UserRow key={u.id} user={u} m={m} />
            ))}
          </ul>
          <Pager
            page={query.page ?? 1}
            limit={LIMIT}
            total={users.data.meta.total}
            label="User pages"
            onPage={(p) => {
              const next = new URLSearchParams(params);
              next.set('page', String(p));
              setParams(next);
            }}
          />
        </>
      )}
    </div>
  );
}

function UserRow({ user: u, m }: { user: User; m: ReturnType<typeof useUserMutations> }) {
  const { user: me } = useAuth();
  const self = me?.id === u.id;
  const busy =
    (m.roles.isPending && m.roles.variables.id === u.id) ||
    (m.status.isPending && m.status.variables.id === u.id);

  return (
    <li className="grid gap-3 border-b py-4 sm:grid-cols-[1fr_auto] sm:items-center">
      <div className="min-w-0">
        <p className="flex flex-wrap items-center gap-2 font-medium">
          {u.name}
          {self && <span className="text-xs font-normal text-ink-subtle">(you)</span>}
          {!u.isActive && (
            <span className="rounded-full border border-destructive/40 px-2 text-xs font-normal text-destructive">
              Deactivated
            </span>
          )}
        </p>
        <p className="truncate text-sm text-ink-muted">{u.email}</p>
        <p className="mt-1 text-xs text-ink-subtle">
          {u.roles.map((r) => ROLE_LABEL[r]).join(', ')} · joined {formatDate(u.createdAt)}
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-1">
        {busy && <Loader2 aria-label="Saving" className="size-4 animate-spin text-ink-subtle" />}
        <RolesDialog user={u} disabled={self || busy} m={m} />
        {u.isActive ? (
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button
                variant="ghost"
                size="sm"
                disabled={self || busy}
                className="text-destructive"
              >
                Deactivate<span className="sr-only"> {u.name}</span>
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Deactivate {u.name}?</AlertDialogTitle>
                <AlertDialogDescription>
                  They are signed out everywhere and can't sign in until you activate them again.
                  Their orders and products stay.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Keep active</AlertDialogCancel>
                <AlertDialogAction
                  onClick={() => {
                    m.status.mutate({ id: u.id, isActive: false });
                  }}
                >
                  Deactivate
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        ) : (
          <Button
            variant="ghost"
            size="sm"
            disabled={self || busy}
            onClick={() => {
              m.status.mutate({ id: u.id, isActive: true });
            }}
          >
            Activate<span className="sr-only"> {u.name}</span>
          </Button>
        )}
      </div>
    </li>
  );
}

function RolesDialog({
  user,
  disabled,
  m,
}: {
  user: User;
  disabled: boolean;
  m: ReturnType<typeof useUserMutations>;
}) {
  const [open, setOpen] = useState(false);
  const [roles, setRoles] = useState<RoleName[]>(user.roles);
  const unchanged =
    roles.length === user.roles.length && roles.every((r) => user.roles.includes(r));

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (o) setRoles(user.roles);
      }}
    >
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm" disabled={disabled}>
          Roles<span className="sr-only"> of {user.name}</span>
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Roles for {user.name}</DialogTitle>
          <DialogDescription>
            Customers buy, sellers list products and fulfil orders, admins run the shop. Pick at
            least one.
          </DialogDescription>
        </DialogHeader>
        <fieldset className="grid gap-3">
          <legend className="sr-only">Roles</legend>
          {ROLES.map((r) => (
            <div key={r} className="flex items-center gap-3">
              <Checkbox
                id={`role-${user.id}-${r}`}
                checked={roles.includes(r)}
                onCheckedChange={(c) => {
                  setRoles((cur) =>
                    c === true
                      ? ROLES.filter((x) => x === r || cur.includes(x))
                      : cur.filter((x) => x !== r),
                  );
                }}
              />
              <Label htmlFor={`role-${user.id}-${r}`}>{ROLE_LABEL[r]}</Label>
            </div>
          ))}
        </fieldset>
        {roles.length === 0 && (
          <p role="alert" className="text-sm text-destructive">
            Choose at least one role.
          </p>
        )}
        <DialogFooter>
          <Button
            variant="ghost"
            onClick={() => {
              setOpen(false);
            }}
          >
            Cancel
          </Button>
          <Button
            disabled={roles.length === 0 || unchanged || m.roles.isPending}
            onClick={() => {
              m.roles.mutate(
                { id: user.id, roles },
                {
                  onSuccess: () => {
                    setOpen(false);
                  },
                },
              );
            }}
            className={cn(m.roles.isPending && 'cursor-wait')}
          >
            {m.roles.isPending && <Loader2 aria-hidden className="animate-spin" />}
            Save roles
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
