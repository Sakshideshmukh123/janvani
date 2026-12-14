import { BarChart3, Building2, LayoutDashboard, ListChecks, LogOut, Map, Menu, MessageSquareText, X } from 'lucide-react';
import { useState } from 'react';
import { NavLink, Outlet } from 'react-router';
import { useAuth } from '../../context/AuthContext.jsx';
import { LanguageScope } from '../../i18n/LanguageContext.jsx';
import { Logo } from '../ui/Layout.jsx';

const NAV = [
  { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/admin/complaints', label: 'Complaints', icon: ListChecks },
  { to: '/admin/map', label: 'Issue map', icon: Map },
  { to: '/admin/departments', label: 'Departments', icon: Building2 },
  { to: '/admin/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/admin/sms', label: 'SMS alerts', icon: MessageSquareText },
];

function SidebarNav({ onNavigate }) {
  return (
    <nav className="flex flex-col gap-0.5" aria-label="Admin">
      {NAV.map(({ to, label, icon: Icon, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          onClick={onNavigate}
          className={({ isActive }) =>
            `flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
              isActive ? 'bg-brand-50 text-brand-800' : 'text-ink-soft hover:bg-black/[0.04] hover:text-ink'
            }`
          }
        >
          <Icon className="size-4" aria-hidden />
          {label}
        </NavLink>
      ))}
    </nav>
  );
}

/** Admin console shell. The console is English-only, so it fixes the language for its subtree. */
export function AdminLayout() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);

  return (
    <LanguageScope lang="en">
      <div className="min-h-screen lg:grid lg:grid-cols-[232px_1fr]">
        <aside className="hidden border-r border-line bg-surface lg:flex lg:flex-col">
          <div className="sticky top-0 flex h-screen flex-col p-4">
            <div className="px-2 pt-1 pb-6">
              <Logo />
              <p className="mt-1 pl-9 text-xs text-muted">Municipal console</p>
            </div>
            <SidebarNav />
            <div className="mt-auto border-t border-line pt-4">
              <p className="truncate px-3 text-sm font-medium">{user?.name}</p>
              <p className="truncate px-3 text-xs text-muted">{user?.email}</p>
              <button
                type="button"
                onClick={logout}
                className="mt-2 flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-ink-soft hover:bg-black/[0.04]"
              >
                <LogOut className="size-4" aria-hidden />
                Log out
              </button>
            </div>
          </div>
        </aside>

        <div className="min-w-0">
          <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-line bg-surface px-4 lg:hidden">
            <Logo />
            <button
              type="button"
              onClick={() => setOpen((v) => !v)}
              aria-expanded={open}
              aria-label="Menu"
              className="flex size-9 items-center justify-center rounded-lg hover:bg-black/[0.04]"
            >
              {open ? <X className="size-5" /> : <Menu className="size-5" />}
            </button>
          </header>
          {open && (
            <div className="border-b border-line bg-surface p-3 lg:hidden">
              <SidebarNav onNavigate={() => setOpen(false)} />
              <button type="button" onClick={logout} className="mt-2 px-3 py-2 text-sm text-ink-soft">
                Log out
              </button>
            </div>
          )}
          <main className="mx-auto max-w-[1240px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
            <Outlet />
          </main>
        </div>
      </div>
    </LanguageScope>
  );
}
