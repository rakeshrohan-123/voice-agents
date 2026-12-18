import React, { useState } from 'react';
import { BookOpen, ChevronRight, Code2, FileText, Phone, Server, Sparkles } from 'lucide-react';
import { Badge } from '../components/ui/Badge';
import { cn } from '../lib/utils';

const sections = [
  { id: 'quickstart', label: 'Quickstart', icon: Sparkles },
  { id: 'agents', label: 'Agents', icon: BookOpen },
  { id: 'models', label: 'Sarvam models', icon: Code2 },
  { id: 'knowledge', label: 'Knowledge base', icon: FileText },
  { id: 'telephony', label: 'Telephony', icon: Phone },
  { id: 'api', label: 'API reference', icon: Server },
];

const CodeBlock: React.FC<{ children: string; title?: string }> = ({ children, title }) => (
  <div className="overflow-hidden rounded-lg border border-line">
    {title && <div className="border-b border-line bg-canvas/60 px-3 py-1.5 font-mono text-[10px] text-ink-400">{title}</div>}
    <pre className="overflow-x-auto bg-ink-950 px-4 py-3.5 font-mono text-[11.5px] leading-relaxed text-ink-100">{children}</pre>
  </div>
);

export const DocsPage: React.FC = () => {
  const [active, setActive] = useState('quickstart');

  return (
    <div className="mx-auto flex max-w-7xl gap-10 px-4 py-10 sm:px-6 lg:px-8">
      <aside className="sticky top-20 hidden h-fit w-52 shrink-0 md:block">
        <p className="mb-2 px-2.5 text-[10px] font-semibold uppercase tracking-wider text-ink-400">Documentation</p>
        <nav className="space-y-0.5">
          {sections.map((s) => {
            const Icon = s.icon;
            return (
              <a
                key={s.id}
                href={`#${s.id}`}
                onClick={() => setActive(s.id)}
                className={cn(
                  'flex items-center gap-2 rounded-md px-2.5 py-1.5 text-[12.5px] transition-colors',
                  active === s.id ? 'bg-brand-50 font-medium text-brand-700' : 'text-ink-600 hover:bg-ink-50',
                )}
              >
                <Icon className="h-3.5 w-3.5" /> {s.label}
              </a>
            );
          })}
        </nav>
        <div className="mt-5 rounded-lg border border-line bg-canvas/60 p-3 text-[10.5px] leading-relaxed text-muted">
          <p className="font-medium text-ink-700">Need help?</p>
          <p className="mt-0.5">Write to <a href="mailto:support@vayuvoice.ai" className="text-brand-600">support@vayuvoice.ai</a>.</p>
        </div>
      </aside>

      <article className="min-w-0 flex-1 space-y-12">
        <div className="border-b border-line pb-6">
          <Badge variant="brand" dot>Developer documentation</Badge>
          <h1 className="mt-3 text-2xl font-semibold text-ink-900">Build with Vayu Voice.ai</h1>
          <p className="mt-2 max-w-2xl text-[13px] leading-relaxed text-muted">
            Everything you need to create agents, connect telephony, attach knowledge and read call analytics.
          </p>
        </div>

        <section id="quickstart" className="scroll-mt-24">
          <h2 className="text-lg font-semibold text-ink-900">Quickstart</h2>
          <p className="mt-2 text-[13px] leading-relaxed text-ink-600">
            The console is the fastest way to start: create an agent, test it in the playground, then attach a phone
            number. For programmatic access, use the REST API with a workspace API key.
          </p>
          <ol className="mt-4 space-y-2 text-[13px] text-ink-600">
            {[
              'Create a workspace account and verify your email.',
              'Add your Sarvam workspace credentials in the backend environment (administrators only).',
              'Build an agent in Agents → Create agent, or call the API.',
              'Test the conversation in the Playground.',
              'Attach a phone number in Phone Numbers and publish.',
            ].map((step, i) => (
              <li key={step} className="flex gap-2.5">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-line bg-canvas font-mono text-[10px] text-ink-500">{i + 1}</span>
                {step}
              </li>
            ))}
          </ol>
          <div className="mt-4">
            <CodeBlock title="health check">{`curl http://localhost:8000/\n# => { "status": "online", "sarvam_api_key_configured": true }`}</CodeBlock>
          </div>
        </section>

        <section id="agents" className="scroll-mt-24">
          <h2 className="text-lg font-semibold text-ink-900">Agents</h2>
          <p className="mt-2 text-[13px] leading-relaxed text-ink-600">
            An agent bundles a language, a model stack, a prompt, knowledge bases and telephony routing. Agents move
            through <code className="rounded bg-canvas px-1 font-mono text-[11px]">draft</code>,{' '}
            <code className="rounded bg-canvas px-1 font-mono text-[11px]">active</code>,{' '}
            <code className="rounded bg-canvas px-1 font-mono text-[11px]">paused</code> and{' '}
            <code className="rounded bg-canvas px-1 font-mono text-[11px]">failed</code> states.
          </p>
          <div className="mt-3">
            <CodeBlock title="agent payload (shape)">{`{\n  "name": "EMI Reminder",\n  "language": "hi-IN",\n  "model": { "llm": "sarvam-105b-conversations", "stt": "saaras:v4", "tts": "bulbul:v3", "voice": "priya" },\n  "instructions": { "systemPrompt": "You are ...", "welcomeMessage": "..." },\n  "knowledgeBaseIds": ["kb_1"],\n  "telephony": { "mode": "sarvam", "inbound": true, "outbound": true }\n}`}</CodeBlock>
          </div>
        </section>

        <section id="models" className="scroll-mt-24">
          <h2 className="text-lg font-semibold text-ink-900">Sarvam models</h2>
          <p className="mt-2 text-[13px] leading-relaxed text-ink-600">
            The voice pipeline is built on Sarvam AI. Model identifiers are configured per agent and sent server-side –
            never from the browser.
          </p>
          <div className="mt-3 overflow-hidden rounded-lg border border-line">
            <table className="w-full text-left text-[12px]">
              <thead className="bg-canvas/60 text-[11px] text-ink-500">
                <tr><th className="px-3 py-2">Stage</th><th className="px-3 py-2">Model</th><th className="px-3 py-2">Purpose</th></tr>
              </thead>
              <tbody className="divide-y divide-line">
                {[
                  ['LLM', 'sarvam-105b-conversations / sarvam-105b', 'Reasoning, tool use, reply generation'],
                  ['STT', 'Saaras v4', 'Speech to text, 11 Indian languages'],
                  ['STT + translate', 'Saaras v4 (mode=translate)', 'Speech to English text'],
                  ['TTS', 'Bulbul v3 / v4-flash', 'Indic speech synthesis'],
                ].map((row) => (
                  <tr key={row[0]}>
                    <td className="px-3 py-2 font-medium text-ink-800">{row[0]}</td>
                    <td className="px-3 py-2 font-mono text-[11px] text-ink-600">{row[1]}</td>
                    <td className="px-3 py-2 text-muted">{row[2]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section id="knowledge" className="scroll-mt-24">
          <h2 className="text-lg font-semibold text-ink-900">Knowledge base</h2>
          <p className="mt-2 text-[13px] leading-relaxed text-ink-600">
            Documents are uploaded, chunked and embedded for retrieval. The agent reads the knowledge base description
            to decide when to query it. Supported formats: PDF, DOCX, TXT, CSV, MD and website URLs.
          </p>
          <ul className="mt-3 space-y-1.5 text-[12.5px] text-ink-600">
            {['Chunking and embedding status are visible per document.', 'The same knowledge base can be attached to multiple agents.', 'Retrieval can be tested before deploying the agent.'].map((t) => (
              <li key={t} className="flex items-start gap-1.5"><ChevronRight className="mt-0.5 h-3 w-3 text-brand-600" /> {t}</li>
            ))}
          </ul>
        </section>

        <section id="telephony" className="scroll-mt-24">
          <h2 className="text-lg font-semibold text-ink-900">Telephony</h2>
          <p className="mt-2 text-[13px] leading-relaxed text-ink-600">
            Connect managed Sarvam numbers or your own SIP trunk, Asterisk or FreeSWITCH deployment. Credentials are
            stored on the backend; the frontend only sends non-secret routing details.
          </p>
          <div className="mt-3">
            <CodeBlock title="outbound call (existing backend endpoint)">{`POST /api/telephony/outbound-call\n{\n  "to_number": "+919876543210",\n  "from_number": "+918064264461",\n  "agent_id": "agent_1",\n  "language_code": "hi-IN"\n}`}</CodeBlock>
          </div>
        </section>

        <section id="api" className="scroll-mt-24">
          <h2 className="text-lg font-semibold text-ink-900">API reference</h2>
          <p className="mt-2 text-[13px] leading-relaxed text-ink-600">
            The backend is a FastAPI service. Interactive OpenAPI docs are served at{' '}
            <code className="rounded bg-canvas px-1 font-mono text-[11px]">/docs</code> when the API is running.
          </p>
          <div className="mt-3 overflow-hidden rounded-lg border border-line">
            <table className="w-full text-left text-[12px]">
              <thead className="bg-canvas/60 text-[11px] text-ink-500">
                <tr><th className="px-3 py-2">Endpoint</th><th className="px-3 py-2">Method</th><th className="px-3 py-2">Description</th></tr>
              </thead>
              <tbody className="divide-y divide-line font-mono text-[11px]">
                {[
                  ['/api/voice/tts', 'POST', 'Synthesize speech with Bulbul'],
                  ['/api/voice/chat', 'POST', 'Agent reply for the playground'],
                  ['/api/telephony/outbound-call', 'POST', 'Dispatch an outbound call'],
                  ['/api/analytics/call-logs', 'GET', 'List interactions'],
                  ['/api/analytics/call-logs/{id}/transcript', 'GET', 'Fetch a transcript'],
                  ['/api/analytics/call-logs/{id}/stream-recording', 'GET', 'Stream call recording'],
                ].map((row) => (
                  <tr key={row[0]}>
                    <td className="px-3 py-2 text-ink-800">{row[0]}</td>
                    <td className="px-3 py-2 text-brand-600">{row[1]}</td>
                    <td className="px-3 py-2 font-sans text-ink-500">{row[2]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </article>
    </div>
  );
};
