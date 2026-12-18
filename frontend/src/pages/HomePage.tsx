import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Asterisk,
  BarChart3,
  BookOpen,
  Bot,
  Check,
  ChevronRight,
  Database,
  FileText,
  Globe2,
  Headphones,
  HeartPulse,
  Home,
  Landmark,
  Languages,
  Mic,
  PhoneCall,
  PhoneIncoming,
  PhoneOutgoing,
  Plug,
  Search,
  Server,
  ShieldCheck,
  ShoppingBag,
  SlidersHorizontal,
  Upload,
  Volume2,
  Workflow,
} from 'lucide-react';
import { DashboardPreview } from '../components/marketing/DashboardPreview';
import { Badge } from '../components/ui/Badge';
import { LANGUAGES } from '../lib/constants';
import { plans } from '../lib/demo-data';
import { cn, formatCurrency } from '../lib/utils';

/* ── Layout helpers ─────────────────────────────────────────────────────── */

const Section: React.FC<{ id?: string; className?: string; children: React.ReactNode }> = ({ id, className, children }) => (
  <section id={id} className={cn('scroll-mt-20', className)}>
    <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">{children}</div>
  </section>
);

const Eyebrow: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-brand-600">{children}</p>
);

const SectionIntro: React.FC<{ eyebrow: string; title: string; description?: string; align?: 'left' | 'center' }> = ({
  eyebrow,
  title,
  description,
  align = 'left',
}) => (
  <div className={cn('max-w-2xl', align === 'center' && 'mx-auto text-center')}>
    <Eyebrow>{eyebrow}</Eyebrow>
    <h2 className="mt-2 text-2xl font-semibold text-ink-900 sm:text-[28px] sm:leading-9">{title}</h2>
    {description && <p className="mt-3 text-[14px] leading-relaxed text-muted">{description}</p>}
  </div>
);

const FeatureCard: React.FC<{
  icon: React.ReactNode;
  title: string;
  children: React.ReactNode;
  meta?: string;
}> = ({ icon, title, children, meta }) => (
  <div className="rounded-xl border border-line bg-white p-5 transition-colors hover:border-ink-200">
    <div className="flex items-center justify-between">
      <span className="flex h-8 w-8 items-center justify-center rounded-md border border-line bg-canvas text-ink-600">{icon}</span>
      {meta && <span className="font-mono text-[10px] uppercase tracking-wide text-ink-400">{meta}</span>}
    </div>
    <h3 className="mt-3.5 text-[14px] font-semibold text-ink-900">{title}</h3>
    <p className="mt-1.5 text-[13px] leading-relaxed text-muted">{children}</p>
  </div>
);

const plansTeaser = plans;

/* ── Page ──────────────────────────────────────────────────────────────── */

export const HomePage: React.FC = () => {
  return (
    <div className="bg-white">
      {/* Hero */}
      <Section className="pb-14 pt-12 sm:pt-16 lg:pb-20 lg:pt-20">
        <div className="grid items-center gap-12 lg:grid-cols-[1.02fr_1fr] lg:gap-16">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-line bg-canvas px-3 py-1 text-[11px] font-medium text-ink-600">
              <span className="h-1.5 w-1.5 rounded-full bg-brand-600" />
              Enterprise voice AI for India
              <span className="text-ink-300">·</span>
              <span className="text-brand-700">Sarvam AI speech models</span>
            </div>

            <h1 className="mt-5 text-[34px] font-semibold leading-[1.12] tracking-tight text-ink-900 sm:text-[44px] lg:text-[48px]">
              Build intelligent voice agents for{' '}
              <span className="text-brand-600">every Indian language.</span>
            </h1>

            <p className="mt-5 max-w-xl text-[15px] leading-relaxed text-muted">
              Create, deploy, and manage intelligent voice agents powered by Sarvam AI. Automate customer
              conversations with natural speech, telephony integration, and enterprise-ready AI workflows.
            </p>

            <div className="mt-7 flex flex-col gap-2.5 sm:flex-row sm:items-center">
              <Link
                to="/signup"
                className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-brand-600 px-5 text-sm font-medium text-white transition-colors hover:bg-brand-700"
              >
                Get started
                <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href="#platform"
                className="inline-flex h-11 items-center justify-center gap-2 rounded-lg border border-line bg-white px-5 text-sm font-medium text-ink-700 transition-colors hover:bg-ink-50"
              >
                Explore platform
              </a>
            </div>

            <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2 text-[11.5px] text-muted">
              {['Sarvam AI speech models', '11 Indian languages', 'SIP · Asterisk · FreeSWITCH'].map((t) => (
                <span key={t} className="inline-flex items-center gap-1.5">
                  <Check className="h-3 w-3 text-brand-600" />
                  {t}
                </span>
              ))}
            </div>
          </div>

          <DashboardPreview />
        </div>
      </Section>

      {/* Industry strip */}
      <Section className="border-y border-line bg-canvas/60 py-6">
        <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
          <p className="text-[11px] font-medium uppercase tracking-wider text-ink-400">Built for voice operations in</p>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-[12.5px] font-medium text-ink-500">
            {['BFSI', 'Insurance', 'E-commerce', 'Healthcare', 'Real estate', 'Logistics', 'Customer support'].map((s) => (
              <span key={s}>{s}</span>
            ))}
          </div>
        </div>
      </Section>

      {/* Platform overview */}
      <Section id="platform" className="py-16 lg:py-24">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <SectionIntro
            eyebrow="Platform"
            title="One control plane for your voice operation."
            description="Vayu Voice.ai connects agent design, Sarvam speech models, telephony and conversation analytics in a single workspace – so teams can move from an idea to a live phone call without stitching tools together."
          />
          <Link to="/docs" className="inline-flex shrink-0 items-center gap-1 text-[13px] font-medium text-brand-600 hover:text-brand-700">
            Read the documentation <ChevronRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="mt-10 grid gap-4 md:grid-cols-3">
          <FeatureCard icon={<Bot className="h-4 w-4" />} title="Agent studio" meta="Build">
            Configure the persona, system prompt, model stack, voice, guardrails and welcome message – then test before
            publishing. Draft, active, paused and failed states are tracked for every agent.
          </FeatureCard>
          <FeatureCard icon={<Workflow className="h-4 w-4" />} title="Voice pipeline" meta="Speak">
            Sarvam STT understands the caller, the LLM reasons over your instructions and knowledge, and Bulbul TTS
            replies in a natural Indian voice – with language switching mid-conversation.
          </FeatureCard>
          <FeatureCard icon={<BarChart3 className="h-4 w-4" />} title="Operations" meta="Run">
            Attach phone numbers, launch inbound and outbound flows, review transcripts and recordings, watch latency
            and success rates, and manage usage and billing from the same console.
          </FeatureCard>
        </div>
      </Section>

      {/* Voice AI capabilities */}
      <Section id="features" className="border-y border-line bg-canvas/50 py-16 lg:py-24">
        <SectionIntro
          eyebrow="Voice AI capabilities"
          title="Speech that sounds local. Workflows that stay enterprise-grade."
          description="Every stage of the voice loop is configurable, observable and grounded in your business context."
        />
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <FeatureCard icon={<Mic className="h-4 w-4" />} title="Speech recognition">
            Saarika transcribes Indian-accented speech in 11 languages, with optional Saaras translation for English
            review of every call.
          </FeatureCard>
          <FeatureCard icon={<Volume2 className="h-4 w-4" />} title="Natural speech synthesis">
            Bulbul voices with selectable speakers, speaking pace and pronunciation handling for Indic scripts.
          </FeatureCard>
          <FeatureCard icon={<Languages className="h-4 w-4" />} title="Language switching">
            A caller can begin in Hindi and continue in Tamil – the agent follows without losing the conversation
            context.
          </FeatureCard>
          <FeatureCard icon={<Database className="h-4 w-4" />} title="Knowledge grounding">
            Attach documents to an agent so answers come from your policies, catalogues and brochures instead of
            guesswork.
          </FeatureCard>
          <FeatureCard icon={<Headphones className="h-4 w-4" />} title="Latency visibility">
            Per-call latency, average response time and pipeline health are visible in the playground and call history.
          </FeatureCard>
          <FeatureCard icon={<ShieldCheck className="h-4 w-4" />} title="Enterprise controls">
            Tenant-scoped data, role-based access, workspace isolation and server-side credentials – no provider keys in
            the browser.
          </FeatureCard>
        </div>
      </Section>

      {/* Agent creation */}
      <Section id="agents" className="py-16 lg:py-24">
        <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-20">
          <div>
            <SectionIntro
              eyebrow="Agent creation"
              title="From prompt to production in one builder."
              description="A guided six-step workflow keeps configuration consistent across every agent your team creates – and every change is reviewable before it goes live."
            />
            <ol className="mt-8 space-y-5">
              {[
                { n: '01', title: 'Define the agent', body: 'Name, purpose, category and primary language.' },
                { n: '02', title: 'Choose the model stack', body: 'LLM, STT, TTS, voice, speed and temperature.' },
                { n: '03', title: 'Write instructions', body: 'System prompt, personality, greeting, fallback and end-call rules.' },
                { n: '04', title: 'Attach knowledge & telephony', body: 'Knowledge bases, phone numbers, inbound and outbound routing.' },
                { n: '05', title: 'Test, then publish', body: 'Run the playground, review the summary and deploy.' },
              ].map((step) => (
                <li key={step.n} className="flex gap-4">
                  <span className="mt-0.5 font-mono text-[11px] font-medium text-brand-600">{step.n}</span>
                  <div>
                    <p className="text-[13.5px] font-medium text-ink-900">{step.title}</p>
                    <p className="mt-0.5 text-[12.5px] leading-relaxed text-muted">{step.body}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>

          {/* builder preview */}
          <div className="rounded-xl border border-line bg-white shadow-raised">
            <div className="flex items-center justify-between border-b border-line px-4 py-3">
              <div className="flex items-center gap-2">
                <span className="flex h-6 w-6 items-center justify-center rounded-md bg-brand-50 text-brand-600">
                  <Bot className="h-3.5 w-3.5" />
                </span>
                <div>
                  <p className="text-[12px] font-semibold text-ink-900">Create voice agent</p>
                  <p className="text-[10px] text-muted">Step 2 of 6 · Model configuration</p>
                </div>
              </div>
              <Badge variant="neutral">Draft</Badge>
            </div>

            <div className="space-y-3.5 p-4">
              <div className="flex gap-1">
                {[0, 1, 2, 3, 4, 5].map((i) => (
                  <span key={i} className={cn('h-1 flex-1 rounded-full', i <= 1 ? 'bg-brand-600' : 'bg-ink-100')} />
                ))}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <p className="mb-1 text-[10px] font-medium text-ink-600">Primary language</p>
                  <div className="flex h-8 items-center justify-between rounded-md border border-line px-2.5 text-[11px] text-ink-800">
                    Hindi (हिन्दी) <ChevronRight className="h-3 w-3 rotate-90 text-ink-300" />
                  </div>
                </div>
                <div>
                  <p className="mb-1 text-[10px] font-medium text-ink-600">Voice</p>
                  <div className="flex h-8 items-center justify-between rounded-md border border-line px-2.5 text-[11px] text-ink-800">
                    Priya · warm <ChevronRight className="h-3 w-3 rotate-90 text-ink-300" />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                {[
                  { k: 'LLM', v: 'Sarvam-M' },
                  { k: 'STT', v: 'Saarika v2' },
                  { k: 'TTS', v: 'Bulbul v3' },
                ].map((m) => (
                  <div key={m.k} className="rounded-md border border-line bg-canvas/50 p-2">
                    <p className="text-[8.5px] uppercase tracking-wide text-ink-400">{m.k}</p>
                    <p className="mt-0.5 text-[10.5px] font-medium text-ink-800">{m.v}</p>
                  </div>
                ))}
              </div>

              <div>
                <div className="mb-1 flex items-center justify-between">
                  <p className="text-[10px] font-medium text-ink-600">System prompt</p>
                  <span className="font-mono text-[9px] text-ink-400">284 / 4000</span>
                </div>
                <div className="rounded-md border border-line bg-white p-2.5 font-mono text-[10px] leading-relaxed text-ink-600">
                  You are an empathetic banking collections executive. Confirm the customer's identity before
                  disclosing any account details. Explain the overdue EMI amount…
                  <span className="ml-0.5 inline-block h-3 w-px animate-pulse bg-brand-600 align-middle" />
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-line pt-3">
                <span className="text-[10px] text-muted">Saved automatically</span>
                <div className="flex gap-1.5">
                  <span className="rounded-md border border-line px-2.5 py-1 text-[10px] font-medium text-ink-600">Save draft</span>
                  <span className="rounded-md bg-brand-600 px-2.5 py-1 text-[10px] font-medium text-white">Continue</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </Section>

      {/* Indian languages */}
      <Section className="border-y border-line bg-canvas/50 py-16 lg:py-24">
        <div className="grid gap-10 lg:grid-cols-[1fr_1.3fr] lg:items-center lg:gap-16">
          <SectionIntro
            eyebrow="Indian language support"
            title="Eleven languages. Native voices. Regional dialects."
            description="Vayu Voice.ai is built around Sarvam's Indic-first speech models, so your agent can greet, listen and respond in the language your customer actually speaks – including code-mixed Hinglish."
          />
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {LANGUAGES.map((lang) => (
              <div key={lang.code} className="flex items-center justify-between rounded-lg border border-line bg-white px-3 py-2.5">
                <div>
                  <p className="text-[13px] font-medium text-ink-900">{lang.native}</p>
                  <p className="text-[10.5px] text-muted">{lang.name}</p>
                </div>
                <span className="font-mono text-[9px] text-ink-300">{lang.code.split('-')[0]}</span>
              </div>
            ))}
          </div>
        </div>
      </Section>

      {/* Knowledge base & RAG */}
      <Section id="knowledge" className="py-16 lg:py-24">
        <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-20">
          <div className="order-2 lg:order-1">
            <div className="rounded-xl border border-line bg-white shadow-raised">
              <div className="flex items-center justify-between border-b border-line px-4 py-3">
                <div className="flex items-center gap-2">
                  <BookOpen className="h-4 w-4 text-brand-600" />
                  <div>
                    <p className="text-[12px] font-semibold text-ink-900">Banking Policy Library</p>
                    <p className="text-[10px] text-muted">Attached to 1 agent · Hybrid retrieval</p>
                  </div>
                </div>
                <Badge variant="success" dot>Indexed</Badge>
              </div>
              <div className="divide-y divide-line">
                {[
                  { name: 'Credit_Card_EMI_FAQs.pdf', meta: '1.4 MB · 48 chunks', status: 'Indexed' },
                  { name: 'Overdue_Fee_Waiver_Policy.docx', meta: '540 KB · 22 chunks', status: 'Indexed' },
                  { name: 'Payment_Link_SOP.txt', meta: '120 KB · 14 chunks', status: 'Indexed' },
                ].map((d) => (
                  <div key={d.name} className="flex items-center justify-between px-4 py-2.5">
                    <div className="flex items-center gap-2">
                      <FileText className="h-3.5 w-3.5 text-ink-300" />
                      <div>
                        <p className="text-[11.5px] font-medium text-ink-800">{d.name}</p>
                        <p className="text-[9.5px] text-muted">{d.meta}</p>
                      </div>
                    </div>
                    <span className="text-[9.5px] font-medium text-emerald-600">{d.status}</span>
                  </div>
                ))}
              </div>
              <div className="border-t border-line bg-canvas/50 p-3">
                <div className="flex items-center gap-2 rounded-md border border-line bg-white px-2.5 py-1.5">
                  <Search className="h-3 w-3 text-ink-400" />
                  <span className="text-[10.5px] text-ink-600">What is the grace period for EMI payment?</span>
                </div>
                <div className="mt-2 rounded-md border border-brand-100 bg-brand-50/60 p-2.5">
                  <p className="text-[9px] font-semibold uppercase tracking-wide text-brand-700">Retrieved · 0.92 relevance</p>
                  <p className="mt-1 text-[10px] leading-relaxed text-ink-700">
                    "A grace period of 5 days applies after the due date before late fees are assessed. Waiver requests
                    above ₹2,500 require a supervisor approval."
                  </p>
                  <p className="mt-1 font-mono text-[8.5px] text-ink-400">source: Overdue_Fee_Waiver_Policy.docx · chunk 12</p>
                </div>
              </div>
            </div>
          </div>

          <div className="order-1 lg:order-2">
            <SectionIntro
              eyebrow="Knowledge base & RAG"
              title="Ground every answer in your own documents."
              description="Upload the policies, catalogues and brochures your agents need. Documents are chunked and embedded for retrieval, and the same knowledge base can serve multiple agents."
            />
            <ul className="mt-6 grid gap-2.5 sm:grid-cols-2">
              {[
                { icon: <Upload className="h-3.5 w-3.5" />, text: 'PDF, DOCX, TXT, CSV, MD' },
                { icon: <Globe2 className="h-3.5 w-3.5" />, text: 'Website URL ingestion' },
                { icon: <SlidersHorizontal className="h-3.5 w-3.5" />, text: 'Chunking & embedding status' },
                { icon: <Search className="h-3.5 w-3.5" />, text: 'Retrieval testing before deploy' },
                { icon: <Plug className="h-3.5 w-3.5" />, text: 'Shared across agents' },
                { icon: <ShieldCheck className="h-3.5 w-3.5" />, text: 'Workspace-scoped storage' },
              ].map((f) => (
                <li key={f.text} className="flex items-center gap-2 text-[12.5px] text-ink-700">
                  <span className="flex h-6 w-6 items-center justify-center rounded-md border border-line bg-canvas text-ink-500">{f.icon}</span>
                  {f.text}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </Section>

      {/* Telephony */}
      <Section id="telephony" className="border-y border-line bg-canvas/50 py-16 lg:py-24">
        <SectionIntro
          eyebrow="Telephony integration"
          title="Bring your numbers, trunks and PBX."
          description="Connect managed Sarvam numbers or your own infrastructure. Credentials stay on the server – the browser never sees your carrier keys."
        />
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { icon: <PhoneCall className="h-4 w-4" />, name: 'Sarvam Native', desc: 'Managed Vobiz DID with KYC, inbound and outbound calling.' },
            { icon: <Server className="h-4 w-4" />, name: 'SIP trunk', desc: 'Connect any SIP provider, map CLI and route calls to agents.' },
            { icon: <Asterisk className="h-4 w-4" />, name: 'Asterisk', desc: 'Attach an existing Asterisk PBX with your dialplan.' },
            { icon: <Workflow className="h-4 w-4" />, name: 'FreeSWITCH', desc: 'Use an existing FreeSWITCH deployment for media and routing.' },
          ].map((t) => (
            <div key={t.name} className="rounded-xl border border-line bg-white p-5">
              <span className="flex h-8 w-8 items-center justify-center rounded-md border border-line bg-canvas text-ink-600">{t.icon}</span>
              <p className="mt-3 text-[13.5px] font-semibold text-ink-900">{t.name}</p>
              <p className="mt-1.5 text-[12px] leading-relaxed text-muted">{t.desc}</p>
            </div>
          ))}
        </div>
        <p className="mt-6 text-[11.5px] text-ink-400">
          Also works with Exotel, Plivo, Twilio, Tata Smartflo and custom carriers over SIP.
        </p>
      </Section>

      {/* Inbound / outbound */}
      <Section className="py-16 lg:py-24">
        <SectionIntro
          eyebrow="Calling"
          title="Answer the phone. Run the campaign."
          description="The same agent can serve an inbound support line and an outbound campaign, with different routing and guardrails."
        />
        <div className="mt-10 grid gap-4 lg:grid-cols-2">
          <div className="rounded-xl border border-line bg-white p-6">
            <div className="flex items-center justify-between">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
                <PhoneIncoming className="h-4 w-4" />
              </span>
              <Badge variant="brand">Inbound</Badge>
            </div>
            <h3 className="mt-4 text-[15px] font-semibold text-ink-900">Inbound lines that resolve, not just route.</h3>
            <p className="mt-2 text-[12.5px] leading-relaxed text-muted">
              Map a number to an agent, set business hours, and let the agent answer, verify, and escalate with full
              context.
            </p>
            <ul className="mt-4 space-y-2 border-t border-line pt-4 text-[12px] text-ink-600">
              {['Number → agent routing and welcome message', 'Caller context and language detection', 'Warm hand-off to a human queue', 'Every call transcribed and recorded'].map((l) => (
                <li key={l} className="flex items-center gap-2">
                  <Check className="h-3 w-3 text-brand-600" /> {l}
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-xl border border-line bg-white p-6">
            <div className="flex items-center justify-between">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
                <PhoneOutgoing className="h-4 w-4" />
              </span>
              <Badge variant="brand">Outbound</Badge>
            </div>
            <h3 className="mt-4 text-[15px] font-semibold text-ink-900">Campaigns that scale beyond a test dial.</h3>
            <p className="mt-2 text-[12.5px] leading-relaxed text-muted">
              Upload contacts, schedule a run, set concurrency, and track connected calls and outcomes per campaign.
            </p>
            <ul className="mt-4 space-y-2 border-t border-line pt-4 text-[12px] text-ink-600">
              {['CSV contact lists with custom variables', 'Immediate or scheduled dispatch', 'Retries for busy and unanswered calls', 'Per-campaign progress and outcomes'].map((l) => (
                <li key={l} className="flex items-center gap-2">
                  <Check className="h-3 w-3 text-brand-600" /> {l}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </Section>

      {/* Use cases */}
      <Section id="solutions" className="border-y border-line bg-canvas/50 py-16 lg:py-24">
        <SectionIntro
          eyebrow="Solutions"
          title="Built for the teams that speak to customers all day."
          description="Voice agents handle the repetitive, high-volume conversations so specialists can focus on the exceptions."
        />
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[
            { icon: <Landmark className="h-4 w-4" />, title: 'BFSI & collections', body: 'EMI reminders, KYC confirmations and payment-link hand-off in the customer’s language.' },
            { icon: <ShieldCheck className="h-4 w-4" />, title: 'Insurance', body: 'Renewal reminders, policy status answers and claim follow-ups with document context.' },
            { icon: <ShoppingBag className="h-4 w-4" />, title: 'E-commerce', body: 'COD address verification, delivery rescheduling and return-policy support before dispatch.' },
            { icon: <HeartPulse className="h-4 w-4" />, title: 'Healthcare', body: 'Appointment booking, reminders and follow-up calls across multiple Indian languages.' },
            { icon: <Home className="h-4 w-4" />, title: 'Real estate', body: 'Lead qualification, project FAQs and site-visit scheduling with brochure knowledge.' },
            { icon: <Headphones className="h-4 w-4" />, title: 'Customer support', body: 'Inbound triage, order status and product questions with escalation to human agents.' },
          ].map((u) => (
            <div key={u.title} className="rounded-xl border border-line bg-white p-5">
              <div className="flex items-center gap-2.5">
                <span className="flex h-7 w-7 items-center justify-center rounded-md bg-brand-50 text-brand-600">{u.icon}</span>
                <p className="text-[13.5px] font-semibold text-ink-900">{u.title}</p>
              </div>
              <p className="mt-2.5 text-[12.5px] leading-relaxed text-muted">{u.body}</p>
            </div>
          ))}
        </div>
      </Section>

      {/* Pricing overview */}
      <Section className="py-16 lg:py-24">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <SectionIntro
            eyebrow="Pricing"
            title="Start small. Scale by the minute."
            description="Every plan includes the agent builder, playground, telephony connections and call history. Limits apply to voice minutes, agents and knowledge bases."
          />
          <Link to="/pricing" className="inline-flex shrink-0 items-center gap-1 text-[13px] font-medium text-brand-600 hover:text-brand-700">
            Compare plans <ChevronRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="mt-10 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {plansTeaser.map((plan) => (
            <div
              key={plan.id}
              className={cn(
                'flex flex-col rounded-xl border bg-white p-5',
                plan.highlight ? 'border-brand-300 ring-1 ring-brand-200' : 'border-line',
              )}
            >
              <div className="flex items-center justify-between">
                <p className="text-[13px] font-semibold text-ink-900">{plan.name}</p>
                {plan.highlight && <Badge variant="brand">Popular</Badge>}
              </div>
              <p className="mt-3 text-[24px] font-semibold text-ink-900">
                {plan.price < 0 ? 'Custom' : plan.price === 0 ? 'Free' : formatCurrency(plan.price)}
                <span className="ml-1 text-[11px] font-normal text-muted">
                  {plan.price > 0 ? `/ ${plan.period}` : plan.price === 0 ? `/ ${plan.period}` : ''}
                </span>
              </p>
              <p className="mt-1 text-[11.5px] leading-relaxed text-muted">{plan.description}</p>
              <ul className="mt-4 flex-1 space-y-1.5 border-t border-line pt-4 text-[11.5px] text-ink-600">
                {plan.features.slice(0, 4).map((f) => (
                  <li key={f} className="flex items-start gap-1.5">
                    <Check className="mt-0.5 h-3 w-3 shrink-0 text-brand-600" /> {f}
                  </li>
                ))}
              </ul>
              <Link
                to={plan.id === 'enterprise' ? 'mailto:sales@vayuvoice.ai' : '/signup'}
                className={cn(
                  'mt-5 inline-flex h-9 items-center justify-center rounded-lg text-[12.5px] font-medium transition-colors',
                  plan.highlight
                    ? 'bg-brand-600 text-white hover:bg-brand-700'
                    : 'border border-line bg-white text-ink-700 hover:bg-ink-50',
                )}
              >
                {plan.id === 'enterprise' ? 'Talk to sales' : 'Start free'}
              </Link>
            </div>
          ))}
        </div>
      </Section>

      {/* CTA */}
      <Section className="pb-20">
        <div className="rounded-2xl border border-line bg-canvas px-6 py-10 sm:px-10 sm:py-12">
          <div className="flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-center">
            <div>
              <h2 className="max-w-xl text-2xl font-semibold text-ink-900">
                Put your first voice agent on a call this week.
              </h2>
              <p className="mt-2 max-w-xl text-[13.5px] leading-relaxed text-muted">
                Start with a free trial, connect your Sarvam workspace and test an agent in the playground before it
                dials a real number.
              </p>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Link
                to="/signup"
                className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-brand-600 px-5 text-[13.5px] font-medium text-white hover:bg-brand-700"
              >
                Get started <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/login"
                className="inline-flex h-10 items-center justify-center rounded-lg border border-line bg-white px-5 text-[13.5px] font-medium text-ink-700 hover:bg-ink-50"
              >
                Sign in
              </Link>
            </div>
          </div>
        </div>
      </Section>
    </div>
  );
};
