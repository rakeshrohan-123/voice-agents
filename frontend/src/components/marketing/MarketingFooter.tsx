import React from 'react';
import { Link } from 'react-router-dom';
import { Logo } from '../ui/Logo';

const columns = [
  {
    title: 'Product',
    links: [
      { label: 'Platform', to: '/#platform' },
      { label: 'Features', to: '/#features' },
      { label: 'Agent builder', to: '/#agents' },
      { label: 'Pricing', to: '/pricing' },
    ],
  },
  {
    title: 'Solutions',
    links: [
      { label: 'BFSI & collections', to: '/#solutions' },
      { label: 'E-commerce', to: '/#solutions' },
      { label: 'Healthcare', to: '/#solutions' },
      { label: 'Real estate', to: '/#solutions' },
    ],
  },
  {
    title: 'Resources',
    links: [
      { label: 'Documentation', to: '/docs' },
      { label: 'Knowledge base', to: '/#knowledge' },
      { label: 'Telephony', to: '/#telephony' },
      { label: 'Contact', to: 'mailto:hello@vayuvoice.ai' },
    ],
  },
  {
    title: 'Company',
    links: [
      { label: 'Sign in', to: '/login' },
      { label: 'Get started', to: '/signup' },
      { label: 'Privacy policy', to: '/legal/privacy' },
      { label: 'Terms of service', to: '/legal/terms' },
    ],
  },
];

export const MarketingFooter: React.FC = () => (
  <footer className="border-t border-line bg-canvas">
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="grid gap-10 md:grid-cols-[1.4fr_repeat(4,1fr)]">
        <div className="max-w-xs">
          <Logo />
          <p className="mt-3 text-[13px] leading-relaxed text-muted">
            Enterprise voice AI for Indian languages. Build, test and deploy conversational agents with Sarvam AI speech
            models and your own telephony.
          </p>
          <p className="mt-4 font-mono text-[11px] text-ink-400">hello@vayuvoice.ai</p>
        </div>
        {columns.map((col) => (
          <div key={col.title}>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-400">{col.title}</p>
            <ul className="mt-3 space-y-2">
              {col.links.map((l) => (
                <li key={l.label}>
                  {l.to.startsWith('mailto:') ? (
                    <a href={l.to} className="text-[13px] text-ink-600 transition-colors hover:text-ink-900">
                      {l.label}
                    </a>
                  ) : (
                    <Link to={l.to} className="text-[13px] text-ink-600 transition-colors hover:text-ink-900">
                      {l.label}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <div className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-line pt-6 text-[12px] text-muted sm:flex-row sm:items-center">
        <p>© {new Date().getFullYear()} Vayu Voice.ai. Built for enterprise voice operations in India.</p>
        <div className="flex items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            All systems operational
          </span>
          <Link to="/legal/privacy" className="hover:text-ink-800">Privacy</Link>
          <Link to="/legal/terms" className="hover:text-ink-800">Terms</Link>
        </div>
      </div>
    </div>
  </footer>
);
