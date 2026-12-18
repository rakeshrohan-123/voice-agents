import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { ArrowRight, Menu, X } from 'lucide-react';
import { Logo } from '../ui/Logo';
import { Button } from '../ui/Button';
import { useAuth } from '../../context/AuthContext';
import { cn } from '../../lib/utils';

const links = [
  { label: 'Platform', to: '/#platform' },
  { label: 'Features', to: '/#features' },
  { label: 'Solutions', to: '/#solutions' },
  { label: 'Documentation', to: '/docs' },
  { label: 'Pricing', to: '/pricing' },
];

export const MarketingNav: React.FC = () => {
  const [open, setOpen] = useState(false);
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link to="/" className="shrink-0" aria-label="Vayu Voice.ai home">
          <Logo size="lg" />
        </Link>

        <nav className="hidden items-center gap-1 lg:flex" aria-label="Main">
          {links.map((l) =>
            l.to.startsWith('/#') ? (
              <a
                key={l.label}
                href={l.to}
                className="rounded-md px-3 py-2 text-[13px] font-medium text-ink-600 transition-colors hover:bg-ink-50 hover:text-ink-900"
              >
                {l.label}
              </a>
            ) : (
              <NavLink
                key={l.label}
                to={l.to}
                className={({ isActive }) =>
                  cn(
                    'rounded-md px-3 py-2 text-[13px] font-medium transition-colors hover:bg-ink-50 hover:text-ink-900',
                    isActive ? 'text-ink-900' : 'text-ink-600',
                  )
                }
              >
                {l.label}
              </NavLink>
            ),
          )}
        </nav>

        <div className="hidden items-center gap-2 lg:flex">
          {isAuthenticated ? (
            <Button onClick={() => navigate('/dashboard')} rightIcon={<ArrowRight className="h-4 w-4" />}>
              Open console
            </Button>
          ) : (
            <>
              <Link
                to="/login"
                className="rounded-md px-3 py-2 text-[13px] font-medium text-ink-600 transition-colors hover:bg-ink-50 hover:text-ink-900"
              >
                Sign in
              </Link>
              <Button onClick={() => navigate('/signup')}>Get started</Button>
            </>
          )}
        </div>

        <button
          className="rounded-md p-2 text-ink-600 hover:bg-ink-50 lg:hidden"
          onClick={() => setOpen((o) => !o)}
          aria-label="Toggle navigation"
          aria-expanded={open}
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {open && (
        <div className="border-t border-line bg-white px-4 pb-4 pt-2 lg:hidden">
          <nav className="space-y-0.5" aria-label="Mobile">
            {links.map((l) =>
              l.to.startsWith('/#') ? (
                <a
                  key={l.label}
                  href={l.to}
                  onClick={() => setOpen(false)}
                  className="block rounded-md px-3 py-2 text-sm font-medium text-ink-700 hover:bg-ink-50"
                >
                  {l.label}
                </a>
              ) : (
                <Link
                  key={l.label}
                  to={l.to}
                  onClick={() => setOpen(false)}
                  className="block rounded-md px-3 py-2 text-sm font-medium text-ink-700 hover:bg-ink-50"
                >
                  {l.label}
                </Link>
              ),
            )}
          </nav>
          <div className="mt-3 flex flex-col gap-2 border-t border-line pt-3">
            {isAuthenticated ? (
              <Button onClick={() => { setOpen(false); navigate('/dashboard'); }}>Open console</Button>
            ) : (
              <>
                <Button variant="outline" onClick={() => { setOpen(false); navigate('/login'); }}>
                  Sign in
                </Button>
                <Button onClick={() => { setOpen(false); navigate('/signup'); }}>Get started</Button>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
};
