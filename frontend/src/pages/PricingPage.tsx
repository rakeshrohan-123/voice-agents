import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check, Minus } from 'lucide-react';
import { Badge } from '../components/ui/Badge';
import { plans } from '../lib/demo-data';
import { cn, formatCurrency } from '../lib/utils';

const comparison: { label: string; values: [string, string, string, string] }[] = [
  { label: 'Voice minutes / month', values: ['60', '500', '2,500', 'Custom'] },
  { label: 'Voice agents', values: ['1', '5', '20', 'Unlimited'] },
  { label: 'Knowledge bases', values: ['1', '3', '10', 'Unlimited'] },
  { label: 'Concurrent calls', values: ['2', '10', '50', 'Custom'] },
  { label: 'Inbound & outbound calling', values: ['✓', '✓', '✓', '✓'] },
  { label: 'Bulk campaigns', values: ['—', '✓', '✓', '✓'] },
  { label: 'Call recordings & transcripts', values: ['✓', '✓', '✓', '✓'] },
  { label: 'Advanced analytics', values: ['—', '—', '✓', '✓'] },
  { label: 'SIP / PBX connections', values: ['—', '1', '3', 'Unlimited'] },
  { label: 'Role-based access control', values: ['—', '✓', '✓', '✓'] },
  { label: 'Support', values: ['Community', 'Email', 'Priority', 'Dedicated SLA'] },
  { label: 'SSO & audit exports', values: ['—', '—', '✓', '✓'] },
];

const faqs = [
  {
    q: 'What counts as a voice minute?',
    a: 'Any connected call handled by an agent – inbound, outbound, playground voice sessions or campaign calls. Time is measured from connection to hang-up and rounded up per minute.',
  },
  {
    q: 'Do I need my own Sarvam AI account?',
    a: 'No. Sarvam speech and language models are provisioned through the platform. If you already have your own Sarvam workspace, enterprise deployments can bring their own keys.',
  },
  {
    q: 'Can I use my existing phone numbers?',
    a: 'Yes. Connect your carrier over SIP or attach an existing Asterisk or FreeSWITCH deployment. Managed Sarvam Vobiz numbers are available if you want us to handle the carrier.',
  },
  {
    q: 'How are credits and overages handled?',
    a: 'Each workspace has a minute allowance and a credit balance. When the allowance runs out, calls are blocked until you top up or upgrade – we never silently overage your account.',
  },
  {
    q: 'Is there a free trial?',
    a: 'New workspaces start with 60 trial minutes and one agent, enough to build and test a flow end to end. No card is required to start.',
  },
  {
    q: 'How does Enterprise billing work?',
    a: 'Enterprise plans are quoted based on committed minutes, concurrency and support requirements. Payments are handled by your account manager via Razorpay or bank transfer.',
  },
];

export const PricingPage: React.FC = () => (
  <div>
    <div className="border-b border-line bg-canvas/50">
      <div className="mx-auto max-w-7xl px-4 py-14 text-center sm:px-6 lg:px-8 lg:py-20">
        <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-brand-600">Pricing</p>
        <h1 className="mx-auto mt-3 max-w-2xl text-3xl font-semibold tracking-tight text-ink-900 sm:text-4xl">
          Pay for the conversations you run.
        </h1>
        <p className="mx-auto mt-4 max-w-xl text-[14px] leading-relaxed text-muted">
          Start on the free trial, move to a monthly plan as volume grows, and talk to us when you need dedicated
          telephony or an SLA.
        </p>
      </div>
    </div>

    <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {plans.map((plan) => (
          <div
            key={plan.id}
            className={cn(
              'relative flex flex-col rounded-xl border bg-white p-5',
              plan.highlight ? 'border-brand-300 shadow-raised ring-1 ring-brand-200' : 'border-line',
            )}
          >
            {plan.highlight && (
              <span className="absolute -top-2.5 left-5">
                <Badge variant="brand">Most popular</Badge>
              </span>
            )}
            <div className="flex items-center justify-between">
              <p className="text-[13.5px] font-semibold text-ink-900">{plan.name}</p>
              {plan.price < 0 && <Badge variant="outline">Custom</Badge>}
            </div>
            <p className="mt-3 text-[28px] font-semibold text-ink-900">
              {plan.price < 0 ? 'Let\'s talk' : plan.price === 0 ? 'Free' : formatCurrency(plan.price)}
              <span className="ml-1 text-[11px] font-normal text-muted">{plan.price > 0 ? `/ ${plan.period}` : plan.price === 0 ? `/ ${plan.period}` : ''}</span>
            </p>
            <p className="mt-1 min-h-[32px] text-[11.5px] leading-relaxed text-muted">{plan.description}</p>
            <ul className="mt-4 flex-1 space-y-2 border-t border-line pt-4 text-[12px] text-ink-600">
              {plan.features.map((f) => (
                <li key={f} className="flex items-start gap-1.5">
                  <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-600" /> {f}
                </li>
              ))}
            </ul>
            <Link
              to={plan.id === 'enterprise' ? 'mailto:sales@vayuvoice.ai' : '/signup'}
              className={cn(
                'mt-5 inline-flex h-10 items-center justify-center gap-1 rounded-lg text-[13px] font-medium transition-colors',
                plan.highlight
                  ? 'bg-brand-600 text-white hover:bg-brand-700'
                  : 'border border-line bg-white text-ink-700 hover:bg-ink-50',
              )}
            >
              {plan.id === 'enterprise' ? 'Talk to sales' : plan.id === 'trial' ? 'Start free trial' : 'Get started'}
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        ))}
      </div>

      {/* Comparison */}
      <div className="mt-16">
        <h2 className="text-xl font-semibold text-ink-900">Compare plans</h2>
        <p className="mt-1 text-[12.5px] text-muted">Limits are per workspace and reset every billing cycle.</p>
        <div className="mt-5 overflow-x-auto rounded-xl border border-line">
          <table className="w-full min-w-[720px] text-left text-[12px]">
            <thead className="border-b border-line bg-canvas/60 text-[11px] font-semibold text-ink-600">
              <tr>
                <th className="px-4 py-3">Capability</th>
                {plans.map((p) => (
                  <th key={p.id} className="px-4 py-3 text-center">{p.name}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {comparison.map((row) => (
                <tr key={row.label} className="hover:bg-canvas/40">
                  <td className="px-4 py-2.5 text-ink-700">{row.label}</td>
                  {row.values.map((v, i) => (
                    <td key={i} className="px-4 py-2.5 text-center text-ink-600">
                      {v === '✓' ? <Check className="mx-auto h-3.5 w-3.5 text-emerald-600" /> : v === '—' ? <Minus className="mx-auto h-3.5 w-3.5 text-ink-300" /> : v}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* FAQ */}
      <div className="mt-16 grid gap-10 lg:grid-cols-[0.8fr_1.2fr]">
        <div>
          <h2 className="text-xl font-semibold text-ink-900">Questions, answered</h2>
          <p className="mt-2 text-[13px] leading-relaxed text-muted">
            Still unsure which plan fits? Write to{' '}
            <a href="mailto:sales@vayuvoice.ai" className="text-brand-600 hover:text-brand-700">sales@vayuvoice.ai</a> and
            we will size it with you.
          </p>
        </div>
        <div className="divide-y divide-line rounded-xl border border-line">
          {faqs.map((faq) => (
            <details key={faq.q} className="group px-4 py-3.5 open:bg-canvas/30">
              <summary className="flex cursor-pointer list-none items-center justify-between text-[13px] font-medium text-ink-800">
                {faq.q}
                <span className="text-ink-300 transition-transform group-open:rotate-45">+</span>
              </summary>
              <p className="mt-2 text-[12px] leading-relaxed text-muted">{faq.a}</p>
            </details>
          ))}
        </div>
      </div>
    </div>
  </div>
);
