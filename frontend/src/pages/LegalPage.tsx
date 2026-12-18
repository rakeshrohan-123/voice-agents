import React from 'react';
import { useParams } from 'react-router-dom';

const content = {
  privacy: {
    title: 'Privacy policy',
    updated: 'December 2026',
    sections: [
      { h: 'Information we collect', p: 'Account details (name, work email, company, phone), workspace configuration (agents, knowledge bases, phone numbers) and call metadata processed on your behalf. Call audio and transcripts are stored only as long as your retention settings allow.' },
      { h: 'How we use it', p: 'To operate the voice platform, route and analyze calls, provide support and improve reliability. We never sell customer data, and we do not use your call content to train third-party models.' },
      { h: 'Sub-processors', p: 'Sarvam AI provides speech and language models; telephony carriers route calls; cloud infrastructure hosts the platform. Each sub-processor is bound by data-processing agreements.' },
      { h: 'Data residency & security', p: 'Customer data is tenant-isolated, encrypted in transit, and access is role-based and audited. Enterprise workspaces can request specific data residency arrangements.' },
      { h: 'Your rights', p: 'You can export or delete workspace data from Settings, or contact privacy@vayuvoice.ai for access, correction or deletion requests.' },
      { h: 'Contact', p: 'Questions about this policy: privacy@vayuvoice.ai.' },
    ],
  },
  terms: {
    title: 'Terms of service',
    updated: 'December 2026',
    sections: [
      { h: 'Using the service', p: 'You may use Vayu Voice.ai only for lawful business communications. You are responsible for the content of your agents, the consent of the people you call, and compliance with TRAI and other applicable regulations.' },
      { h: 'Accounts', p: 'Keep your credentials secure and your contact information accurate. Workspace administrators are responsible for the actions of their members.' },
      { h: 'Subscriptions & payments', p: 'Paid plans renew monthly until cancelled. Voice minutes are consumed by connected calls. Payments are processed by Razorpay; fees are non-refundable except where required by law.' },
      { h: 'Acceptable use', p: 'No spam, harassment, impersonation or deceptive calling. We may suspend accounts that violate these rules or place unlawful calls.' },
      { h: 'Availability & liability', p: 'The service is provided as-is with the availability described in your plan. Our aggregate liability is limited to the fees paid in the previous three months.' },
      { h: 'Contact', p: 'Questions about these terms: legal@vayuvoice.ai.' },
    ],
  },
} as const;

export const LegalPage: React.FC = () => {
  const { type } = useParams<{ type: string }>();
  const doc = content[type === 'terms' ? 'terms' : 'privacy'];

  return (
    <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6 lg:px-8">
      <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-brand-600">Legal</p>
      <h1 className="mt-2 text-2xl font-semibold text-ink-900">{doc.title}</h1>
      <p className="mt-1 text-[12px] text-muted">Last updated {doc.updated}</p>
      <div className="mt-8 space-y-7">
        {doc.sections.map((s) => (
          <section key={s.h}>
            <h2 className="text-[14px] font-semibold text-ink-900">{s.h}</h2>
            <p className="mt-1.5 text-[13px] leading-relaxed text-ink-600">{s.p}</p>
          </section>
        ))}
      </div>
      <p className="mt-10 border-t border-line pt-4 text-[11px] text-ink-400">
        This document is a product template and should be reviewed by qualified counsel before launch.
      </p>
    </div>
  );
};
