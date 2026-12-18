import React, { useMemo, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  ChevronDown,
  ChevronsUpDown,
  CircleHelp,
  Command,
  CreditCard,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Settings,
  ShieldCheck,
  UserCog,
  X,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { Logo } from '../ui/Logo';
import { Avatar } from '../ui/Avatar';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Dropdown, DropdownItem, DropdownLabel, DropdownSeparator } from '../ui/Dropdown';
import { Modal } from '../ui/Modal';
import { Progress } from '../ui/Progress';
import { useAuth } from '../../context/AuthContext';
import { cn } from '../../lib/utils';

export interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  end?: boolean;
  badge?: string;
}

export interface NavSection {
  label: string;
  items: NavItem[];
}

interface AppShellProps {
  sections: NavSection[];
  variant?: 'workspace' | 'admin';
}

const DEV = import.meta.env.DEV;

export const AppShell: React.FC<AppShellProps> = ({ sections, variant = 'workspace' }) => {
  const { user, logout, switchRole } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');

  const flatNav = useMemo(() => sections.flatMap((s) => s.items), [sections]);
  const activeItem = useMemo(() => {
    const matches = flatNav.filter((item) =>
      item.end ? location.pathname === item.to : location.pathname === item.to || location.pathname.startsWith(item.to + '/'),
    );
    return matches.sort((a, b) => b.to.length - a.to.length)[0];
  }, [flatNav, location.pathname]);

  const searchResults = flatNav.filter((i) => i.label.toLowerCase().includes(query.toLowerCase()));

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const sidebar = (
    <aside
      className={cn(
        'flex h-full flex-col border-r border-line bg-white transition-[width] duration-200',
        collapsed ? 'w-16' : 'w-60',
      )}
    >
      {/* Brand */}
      <div className={cn('flex h-14 shrink-0 items-center border-b border-line', collapsed ? 'justify-center px-2' : 'justify-between px-4')}>
        <Link to={variant === 'admin' ? '/admin' : '/dashboard'} aria-label="Vayu Voice.ai">
          <Logo showWordmark={!collapsed} size="md" />
        </Link>
        {!collapsed && (
          <button
            onClick={() => setCollapsed(true)}
            className="hidden rounded-md p-1.5 text-ink-400 hover:bg-ink-50 hover:text-ink-700 lg:block"
            aria-label="Collapse sidebar"
          >
            <PanelLeftClose className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Workspace switcher */}
      <div className={cn('shrink-0 border-b border-line', collapsed ? 'p-2' : 'p-3')}>
        {collapsed ? (
          <div className="flex justify-center">
            <Avatar name={user?.company || 'Workspace'} size="sm" />
          </div>
        ) : (
          <Dropdown
            width="w-60"
            align="start"
            trigger={
              <button className="flex w-full items-center justify-between gap-2 rounded-lg border border-line bg-white px-2.5 py-2 text-left hover:border-ink-200">
                <span className="flex min-w-0 items-center gap-2">
                  <Avatar name={user?.company || 'Workspace'} size="sm" />
                  <span className="min-w-0">
                    <span className="block truncate text-[12px] font-semibold text-ink-800">
                      {variant === 'admin' ? 'Platform administration' : user?.company || 'My workspace'}
                    </span>
                    <span className="block truncate text-[10px] text-muted">
                      {variant === 'admin' ? 'Super admin' : user?.plan ? `${user.plan} plan` : 'Workspace'}
                    </span>
                  </span>
                </span>
                <ChevronsUpDown className="h-3.5 w-3.5 shrink-0 text-ink-400" />
              </button>
            }
          >
            {(close) => (
              <>
                <DropdownLabel>Workspace</DropdownLabel>
                <DropdownItem
                  onClick={() => {
                    close();
                    navigate('/dashboard');
                  }}
                  icon={<ShieldCheck className="h-4 w-4" />}
                >
                  Voice operations console
                </DropdownItem>
                {user?.role === 'admin' && (
                  <DropdownItem
                    onClick={() => {
                      close();
                      navigate('/admin');
                    }}
                    icon={<UserCog className="h-4 w-4" />}
                  >
                    Admin portal
                  </DropdownItem>
                )}
                <DropdownSeparator />
                <DropdownItem
                  onClick={() => {
                    close();
                    navigate('/settings');
                  }}
                  icon={<Settings className="h-4 w-4" />}
                >
                  Workspace settings
                </DropdownItem>
              </>
            )}
          </Dropdown>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-2 py-2" aria-label={variant === 'admin' ? 'Admin' : 'Workspace'}>
        {sections.map((section, si) => (
          <div key={section.label} className={cn(si > 0 && 'mt-4')}>
            {!collapsed && (
              <p className="mb-1 px-2.5 text-[10px] font-semibold uppercase tracking-wider text-ink-400">{section.label}</p>
            )}
            <ul className="space-y-0.5">
              {section.items.map((item) => {
                const Icon = item.icon;
                return (
                  <li key={item.to}>
                    <NavLink
                      to={item.to}
                      end={item.end}
                      title={collapsed ? item.label : undefined}
                      className={({ isActive }) =>
                        cn(
                          'group flex items-center gap-2.5 rounded-md px-2.5 py-[7px] text-[13px] font-medium transition-colors',
                          collapsed && 'justify-center px-0 py-2',
                          isActive
                            ? 'bg-brand-50 text-brand-700'
                            : 'text-ink-600 hover:bg-ink-50 hover:text-ink-900',
                        )
                      }
                    >
                      {({ isActive }) => (
                        <>
                          <Icon className={cn('h-4 w-4 shrink-0', isActive ? 'text-brand-600' : 'text-ink-400 group-hover:text-ink-600')} />
                          {!collapsed && (
                            <>
                              <span className="flex-1 truncate">{item.label}</span>
                              {item.badge && (
                                <span className="rounded border border-brand-100 bg-brand-50 px-1 text-[9px] font-semibold uppercase tracking-wide text-brand-600">
                                  {item.badge}
                                </span>
                              )}
                            </>
                          )}
                        </>
                      )}
                    </NavLink>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      {/* Footer */}
      <div className={cn('shrink-0 border-t border-line', collapsed ? 'p-2' : 'p-3')}>
        {!collapsed && user && variant === 'workspace' && (
          <div className="mb-3 rounded-lg border border-line bg-canvas/70 p-2.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-medium text-ink-600">Voice minutes</span>
              <span className="num font-semibold text-ink-800">
                {user.minutesUsed}
                {user.minutesLimit === -1 ? '' : ` / ${user.minutesLimit}`}
              </span>
            </div>
            <Progress
              className="mt-1.5"
              size="sm"
              value={user.minutesLimit === -1 ? 12 : user.minutesUsed}
              max={user.minutesLimit === -1 ? 100 : user.minutesLimit}
              tone={user.minutesLimit !== -1 && user.minutesUsed / user.minutesLimit > 0.85 ? 'warning' : 'brand'}
            />
            <Link to="/billing" className="mt-1.5 flex items-center gap-1 text-[10px] font-medium text-brand-600 hover:text-brand-700">
              <CreditCard className="h-3 w-3" /> Manage plan
            </Link>
          </div>
        )}

        {collapsed ? (
          <button
            onClick={() => setCollapsed(false)}
            className="mx-auto flex rounded-md p-2 text-ink-400 hover:bg-ink-50 hover:text-ink-700"
            aria-label="Expand sidebar"
          >
            <PanelLeftOpen className="h-4 w-4" />
          </button>
        ) : (
          <div className="flex items-center justify-between gap-2 px-1">
            <div className="flex min-w-0 items-center gap-2">
              <Avatar name={user?.name || 'Guest'} size="sm" />
              <div className="min-w-0">
                <p className="truncate text-[12px] font-medium text-ink-800">{user?.name || 'Guest'}</p>
                <p className="truncate text-[10px] text-muted">{user?.email}</p>
              </div>
            </div>
            <button onClick={handleLogout} className="rounded-md p-1.5 text-ink-400 hover:bg-ink-50 hover:text-ink-700" title="Sign out">
              <LogOut className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>
    </aside>
  );

  return (
    <div className="flex min-h-screen bg-canvas/50">
      {/* Desktop sidebar */}
      <div className="sticky top-0 hidden h-screen shrink-0 lg:block">{sidebar}</div>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-ink-950/40" onClick={() => setMobileOpen(false)} aria-hidden />
          <div className="absolute inset-y-0 left-0 w-64 animate-slide-in-right bg-white shadow-pop">
            <button
              onClick={() => setMobileOpen(false)}
              className="absolute right-3 top-4 z-10 rounded-md p-1 text-ink-400 hover:bg-ink-50"
              aria-label="Close menu"
            >
              <X className="h-4 w-4" />
            </button>
            {sidebar}
          </div>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Topbar */}
        <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center gap-3 border-b border-line bg-white/95 px-4 backdrop-blur-sm sm:px-6">
          <button
            className="rounded-md p-1.5 text-ink-500 hover:bg-ink-50 lg:hidden"
            onClick={() => setMobileOpen(true)}
            aria-label="Open menu"
          >
            <Menu className="h-5 w-5" />
          </button>

          <div className="flex min-w-0 items-center gap-2 text-[13px]">
            <span className="hidden text-muted sm:inline">{variant === 'admin' ? 'Admin' : 'Workspace'}</span>
            <span className="hidden text-ink-300 sm:inline">/</span>
            <span className="truncate font-medium text-ink-800">{activeItem?.label ?? (variant === 'admin' ? 'Overview' : 'Overview')}</span>
            {variant === 'admin' && <Badge variant="brand" className="ml-1 hidden sm:inline-flex">Super admin</Badge>}
          </div>

          <div className="ml-auto flex items-center gap-1">
            <button
              onClick={() => setSearchOpen(true)}
              className="mr-1 hidden h-8 w-44 items-center gap-2 rounded-md border border-line bg-canvas/60 px-2.5 text-left text-xs text-ink-400 hover:border-ink-200 md:flex xl:w-56"
            >
              <Search className="h-3.5 w-3.5" />
              <span className="flex-1">Search…</span>
              <kbd className="flex items-center gap-0.5 rounded border border-line bg-white px-1 font-mono text-[9px] text-ink-400">
                <Command className="h-2.5 w-2.5" />K
              </kbd>
            </button>

            <a
              href="https://docs.sarvam.ai"
              target="_blank"
              rel="noreferrer"
              className="hidden rounded-md p-2 text-ink-400 hover:bg-ink-50 hover:text-ink-700 sm:block"
              title="Sarvam documentation"
            >
              <CircleHelp className="h-4 w-4" />
            </a>

            <Dropdown
              width="w-72"
              trigger={
                <button className="relative rounded-md p-2 text-ink-400 hover:bg-ink-50 hover:text-ink-700" aria-label="Notifications">
                  <Bell className="h-4 w-4" />
                  <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-brand-600 ring-2 ring-white" />
                </button>
              }
            >
              <DropdownLabel>Notifications</DropdownLabel>
              {[
                { title: 'Call completed', detail: 'Outbound call to +91 98••• 44521 finished · 1m 42s', time: '12m' },
                { title: 'Knowledge document indexed', body: '', detail: 'Credit_Card_EMI_FAQs.pdf is ready for retrieval', time: '1h' },
                { title: 'Usage at 72%', detail: 'Voice minutes are nearing the monthly limit', time: '4h' },
              ].map((n) => (
                <div key={n.title} className="rounded-md px-2.5 py-2 hover:bg-ink-50">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[12px] font-medium text-ink-800">{n.title}</p>
                    <span className="text-[10px] text-ink-400">{n.time}</span>
                  </div>
                  <p className="mt-0.5 text-[11px] leading-snug text-muted">{n.detail}</p>
                </div>
              ))}
            </Dropdown>

            <Dropdown
              width="w-60"
              trigger={
                <button className="ml-1 flex items-center gap-1.5 rounded-md p-0.5 hover:bg-ink-50" aria-label="Account menu">
                  <Avatar name={user?.name || 'Guest'} size="sm" />
                  <ChevronDown className="hidden h-3 w-3 text-ink-400 sm:block" />
                </button>
              }
            >
              {(close) => (
                <>
                  <div className="px-2.5 pb-2 pt-1.5">
                    <p className="text-[13px] font-semibold text-ink-900">{user?.name}</p>
                    <p className="truncate text-[11px] text-muted">{user?.email}</p>
                  </div>
                  <DropdownSeparator />
                  <DropdownItem icon={<Settings className="h-4 w-4" />} onClick={() => { close(); navigate(variant === 'admin' ? '/admin/settings' : '/settings'); }}>
                    Settings
                  </DropdownItem>
                  <DropdownItem icon={<CreditCard className="h-4 w-4" />} onClick={() => { close(); navigate('/billing'); }}>
                    Billing & usage
                  </DropdownItem>
                  {DEV && (
                    <>
                      <DropdownSeparator />
                      <DropdownItem
                        icon={<ShieldCheck className="h-4 w-4" />}
                        onClick={() => {
                          switchRole(user?.role === 'admin' ? 'user' : 'admin');
                          close();
                        }}
                      >
                        {user?.role === 'admin' ? 'Preview as workspace user' : 'Preview admin console'}
                      </DropdownItem>
                    </>
                  )}
                  <DropdownSeparator />
                  <DropdownItem icon={<LogOut className="h-4 w-4" />} danger onClick={handleLogout}>
                    Sign out
                  </DropdownItem>
                </>
              )}
            </Dropdown>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-5 sm:px-6 sm:py-6 lg:px-8">
          <Outlet />
        </main>
      </div>

      {/* Command palette */}
      <Modal open={searchOpen} onClose={() => { setSearchOpen(false); setQuery(''); }} size="md" className="self-start sm:mt-24">
        <div className="-m-1">
          <div className="flex items-center gap-2 border-b border-line pb-3">
            <Search className="h-4 w-4 text-ink-400" />
            <input
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search pages and actions…"
              className="h-8 w-full border-0 bg-transparent text-sm outline-none placeholder:text-ink-300"
            />
            <kbd className="rounded border border-line px-1 font-mono text-[10px] text-ink-400">ESC</kbd>
          </div>
          <div className="max-h-80 overflow-y-auto pt-2">
            {searchResults.length === 0 ? (
              <p className="px-2 py-6 text-center text-xs text-muted">No pages match “{query}”.</p>
            ) : (
              searchResults.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.to}
                    onClick={() => {
                      navigate(item.to);
                      setSearchOpen(false);
                      setQuery('');
                    }}
                    className="flex w-full items-center gap-2.5 rounded-md px-2 py-2 text-left text-[13px] text-ink-700 hover:bg-ink-50"
                  >
                    <Icon className="h-4 w-4 text-ink-400" />
                    {item.label}
                  </button>
                );
              })
            )}
          </div>
        </div>
      </Modal>
    </div>
  );
};
