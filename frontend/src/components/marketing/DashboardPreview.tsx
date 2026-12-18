import React from 'react';
import { Bot, CalendarDays, ChevronDown, LayoutDashboard, Phone, Search, Settings, Sparkles, BookOpen, ArrowUpRight } from 'lucide-react';
import { Badge } from '../ui/Badge';
import { UsageChart } from '../ui/UsageChart';

const nav = [
  { label: 'Overview', icon: LayoutDashboard, active: true },
  { label: 'Agents', icon: Bot },
  { label: 'Playground', icon: Sparkles },
  { label: 'Knowledge', icon: BookOpen },
  { label: 'Calls', icon: Phone },
];

const series = [
  { label: 'Mon', value: 320 },
  { label: 'Tue', value: 410 },
  { label: 'Wed', value: 380 },
  { label: 'Thu', value: 520 },
  { label: 'Fri', value: 470 },
  { label: 'Sat', value: 610 },
  { label: 'Sun', value: 560 },
];

/**
 * Compact, realistic product preview used in the hero.
 * Deliberately built from the same design tokens as the real console.
 */
export const DashboardPreview: React.FC = () => (
  <div className="relative">
    <div className="overflow-hidden rounded-xl border border-line bg-white shadow-pop">
      {/* window chrome */}
      <div className="flex items-center gap-2 border-b border-line bg-canvas/70 px-3 py-2">
        <span className="flex gap-1.5">
          <span className="h-2 w-2 rounded-full bg-ink-200" />
          <span className="h-2 w-2 rounded-full bg-ink-200" />
          <span className="h-2 w-2 rounded-full bg-ink-200" />
        </span>
        <span className="mx-auto flex items-center gap-1.5 rounded border border-line bg-white px-2.5 py-0.5 font-mono text-[9px] text-ink-400">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
          app.vayuvoice.ai/dashboard
        </span>
        <span className="w-8" />
      </div>

      <div className="flex">
        {/* mini sidebar */}
        <div className="hidden w-[104px] shrink-0 flex-col border-r border-line bg-white p-2 sm:flex">
          <div className="flex items-center gap-1.5 px-1 py-1.5">
            <span className="flex h-4 w-4 items-center justify-center rounded bg-brand-600">
              <span className="text-[7px] font-bold text-white">V</span>
            </span>
            <span className="text-[8px] font-semibold text-ink-800">Vayu Voice<span className="text-brand-600">.ai</span></span>
          </div>
          <div className="mt-2 space-y-0.5">
            {nav.map((n) => {
              const Icon = n.icon;
              return (
                <div
                  key={n.label}
                  className={`flex items-center gap-1.5 rounded px-1.5 py-1 text-[8px] font-medium ${
                    n.active ? 'bg-brand-50 text-brand-700' : 'text-ink-500'
                  }`}
                >
                  <Icon className={`h-2.5 w-2.5 ${n.active ? 'text-brand-600' : 'text-ink-400'}`} />
                  {n.label}
                </div>
              );
            })}
          </div>
          <div className="mt-auto space-y-0.5 border-t border-line pt-2">
            <div className="flex items-center gap-1.5 rounded px-1.5 py-1 text-[8px] text-ink-500">
              <Settings className="h-2.5 w-2.5 text-ink-400" /> Settings
            </div>
          </div>
        </div>

        {/* mini content */}
        <div className="min-w-0 flex-1 p-3">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[11px] font-semibold text-ink-900">Overview</p>
              <p className="text-[8px] text-muted">Meridian Finserv · Production</p>
            </div>
            <span className="flex items-center gap-1 rounded border border-line px-1.5 py-0.5 text-[8px] text-ink-500">
              <CalendarDays className="h-2.5 w-2.5" /> Last 7 days <ChevronDown className="h-2.5 w-2.5" />
            </span>
          </div>

          <div className="mt-2.5 grid grid-cols-3 gap-1.5">
            {[
              { label: 'Active agents', value: '4', delta: '+1' },
              { label: 'Calls', value: '2,842', delta: '+12.4%' },
              { label: 'Voice minutes', value: '3,120', delta: '72% used' },
            ].map((k) => (
              <div key={k.label} className="rounded-md border border-line bg-white p-1.5">
                <p className="text-[7px] text-muted">{k.label}</p>
                <p className="num text-[12px] font-semibold text-ink-900">{k.value}</p>
                <p className="text-[7px] text-emerald-600">{k.delta}</p>
              </div>
            ))}
          </div>

          <div className="mt-2 rounded-md border border-line p-2">
            <div className="flex items-center justify-between">
              <p className="text-[8px] font-medium text-ink-700">Call volume</p>
              <Badge variant="success" dot className="px-1 py-0 text-[6.5px] leading-3">
                Live
              </Badge>
            </div>
            <UsageChart data={series} height={96} className="mt-1" />
          </div>

          <div className="mt-2 rounded-md border border-line">
            <div className="flex items-center justify-between border-b border-line px-2 py-1.5">
              <p className="text-[8px] font-medium text-ink-700">Recent calls</p>
              <span className="flex items-center gap-0.5 text-[7px] text-brand-600">
                View all <ArrowUpRight className="h-2 w-2" />
              </span>
            </div>
            {[
              { num: '+91 98••• 44521', agent: 'EMI Collector', dur: '01:42', ok: true },
              { num: '+91 94••• 88921', agent: 'COD Verification', dur: '00:58', ok: true },
              { num: '+91 88••• 12390', agent: 'Lead Qualifier', dur: '02:14', ok: false },
            ].map((c) => (
              <div key={c.num} className="flex items-center justify-between border-b border-line px-2 py-1 text-[7.5px] last:border-0">
                <span className="font-mono text-ink-700">{c.num}</span>
                <span className="hidden text-muted md:inline">{c.agent}</span>
                <span className="font-mono text-ink-500">{c.dur}</span>
                <span className={`flex items-center gap-0.5 ${c.ok ? 'text-emerald-600' : 'text-red-600'}`}>
                  <span className={`h-1 w-1 rounded-full ${c.ok ? 'bg-emerald-500' : 'bg-red-500'}`} />
                  {c.ok ? 'Completed' : 'No answer'}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  </div>
  );

