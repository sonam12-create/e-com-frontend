import { ChevronDown, UserRound } from 'lucide-react';
import { Link, useNavigate } from 'react-router';

import { useAuth } from '@/auth/auth-context';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

import { cn } from '@/lib/utils';

import { BAR_BUTTON } from './bar';
import { useAccountLinks } from './nav-links';

export function AccountMenu() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const groups = useAccountLinks();

  if (!user) {
    return (
      <Button asChild variant="ghost" className={BAR_BUTTON}>
        <Link to="/login">
          <UserRound aria-hidden />
          Sign in
        </Link>
      </Button>
    );
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          className={cn('gap-1.5', BAR_BUTTON)}
          aria-label={`Account menu for ${user.name}`}
        >
          <UserRound aria-hidden />
          <span className="hidden max-w-32 truncate lg:inline">{user.name}</span>
          <ChevronDown aria-hidden className="size-4 opacity-60" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        <DropdownMenuLabel className="font-normal">
          <span className="block truncate font-medium">{user.name}</span>
          <span className="block truncate text-xs text-muted-foreground">{user.email}</span>
        </DropdownMenuLabel>
        {groups.map((group) => (
          <DropdownMenuGroup key={group.label}>
            <DropdownMenuSeparator />
            <DropdownMenuLabel className="text-xs text-muted-foreground">
              {group.label}
            </DropdownMenuLabel>
            {group.links.map((link) => (
              <DropdownMenuItem key={link.to} asChild className="min-h-10">
                <Link to={link.to}>
                  <link.icon aria-hidden />
                  {link.label}
                </Link>
              </DropdownMenuItem>
            ))}
          </DropdownMenuGroup>
        ))}
        <DropdownMenuSeparator />
        <DropdownMenuItem
          className="min-h-10"
          onSelect={() => {
            // Leave protected pages first, so the guard doesn't bounce to /login?next=...
            void navigate('/');
            void logout();
          }}
        >
          Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
