import React from 'react';
import { Link, Outlet } from 'react-router-dom';
import { MarketingNav } from './MarketingNav';
import { MarketingFooter } from './MarketingFooter';
import { Logo } from '../ui/Logo';

export const MarketingLayout: React.FC = () => (
  <div className="flex min-h-screen flex-col bg-white">
    <MarketingNav />
    <main className="flex-1">
      <Outlet />
    </main>
    <MarketingFooter />
  </div>
);

/** Shared layout for auth screens – form on the left, quiet brand panel on the right. */
export const AuthLayout: React.FC = () => (
  <div className="flex min-h-screen bg-white">
    <div className="flex w-full flex-col px-5 py-8 sm:px-10 lg:w-[52%] lg:px-16">
      <Link to="/" className="inline-flex w-fit">
        <Logo size="lg" />
      </Link>
      <div className="flex flex-1 items-center justify-center py-10">
        <div className="w-full max-w-[420px]">
          <Outlet />
        </div>
      </div>
      <p className="text-[11px] text-ink-400">
        © {new Date().getFullYear()} Vayu Voice.ai ·{' '}
        <Link to="/legal/privacy" className="hover:text-ink-600">Privacy</Link> ·{' '}
        <Link to="/legal/terms" className="hover:text-ink-600">Terms</Link>
      </p>
    </div>

    <aside className="relative hidden overflow-hidden border-l border-line bg-canvas lg:flex lg:w-[48%] lg:flex-col lg:justify-between lg:p-12">
      <div className="absolute inset-0 surface-grid opacity-60" aria-hidden />
      <div className="relative">
        <span className="inline-flex items-center gap-2 rounded-full border border-line bg-white px-3 py-1 text-[11px] font-medium text-ink-600">
          <span className="h-1.5 w-1.5 rounded-full bg-brand-600" />
          Enterprise voice AI platform
        </span>
      </div>

      <div className="relative max-w-md">
        <p className="text-[13px] font-semibold uppercase tracking-wider text-brand-600">Vayu Voice.ai</p>
        <h2 className="mt-3 text-3xl font-semibold leading-tight text-ink-900">
          Voice agents that speak India's languages, on the phone lines you already own.
        </h2>
        <p className="mt-4 text-sm leading-relaxed text-muted">
          Configure Sarvam speech models, attach knowledge bases, connect SIP or your PBX, and test the agent before
          it ever dials a customer.
        </p>

        <ul className="mt-8 space-y-3">
          {[
            '11 Indian languages with native voices',
            'Inbound and outbound telephony',
            'Knowledge-grounded answers with citations',
            'Full transcripts, recordings and analytics',
          ].map((item) => (
            <li key={item} className="flex items-center gap-2.5 text-[13px] text-ink-700">
              <span className="flex h-4 w-4 items-center justify-center rounded-full bg-brand-600 text-[9px] font-bold text-white">
                ✓
              </span>
              {item}
            </li>
          ))}
        </ul>
      </div>

      <div className="relative flex items-center gap-3 text-[11px] text-ink-400">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
          Sarvam speech engine
        </span>
        <span>·</span>
        <span>Built for enterprise scale</span>
      </div>
    </aside>
  </div>
);
