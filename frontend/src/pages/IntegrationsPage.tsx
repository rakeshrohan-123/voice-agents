import React, { useEffect, useState } from 'react';
import {
  Asterisk,
  Bot,
  CheckCircle2,
  CreditCard,
  Globe,
  Landmark,
  MessageSquare,
  Phone,
  Plug,
  Server,
  ShieldCheck,
  Webhook,
  Workflow,
} from 'lucide-react';
import { usePersistentState } from '../hooks/usePersistentState';
import { apiUrl } from '../lib/utils';
import { PageHeader } from '../components/ui/PageHeader';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/Card';
import { Field, Input, Select } from '../components/ui/Form';
import { Modal } from '../components/ui/Modal';
import { Checkbox } from '../components/ui/Form';
import { LLM_MODELS, STT_MODELS, TTS_MODELS } from '../lib/constants';

interface Integration {
  id: string;
  name: string;
  description: string;
  category: 'Telephony' | 'CRM' | 'Payments' | 'AI models' | 'Messaging';
  icon: React.ReactNode;
}

const integrations: Integration[] = [
  { id: 'sarvam', name: 'Sarvam AI', description: 'Speech and language models powering STT, LLM reasoning and TTS.', category: 'AI models', icon: <Bot className="h-4 w-4" /> },
  { id: 'sip', name: 'SIP trunk', description: 'Connect any SIP carrier for inbound and outbound calling.', category: 'Telephony', icon: <Server className="h-4 w-4" /> },
  { id: 'asterisk', name: 'Asterisk', description: 'Attach an Asterisk PBX and route calls through your dialplan.', category: 'Telephony', icon: <Asterisk className="h-4 w-4" /> },
  { id: 'freeswitch', name: 'FreeSWITCH', description: 'Use FreeSWITCH for media handling and call routing.', category: 'Telephony', icon: <Workflow className="h-4 w-4" /> },
  { id: 'hubspot', name: 'HubSpot', description: 'Sync contacts, lead status and call outcomes to your CRM.', category: 'CRM', icon: <Landmark className="h-4 w-4" /> },
  { id: 'salesforce', name: 'Salesforce', description: 'Write call summaries and dispositions back to Salesforce.', category: 'CRM', icon: <Globe className="h-4 w-4" /> },
  { id: 'webhook', name: 'Webhooks', description: 'Receive call events and transcripts at your own endpoint.', category: 'Messaging', icon: <Webhook className="h-4 w-4" /> },
  { id: 'razorpay', name: 'Razorpay', description: 'Subscription billing and UPI / card payments for Indian customers.', category: 'Payments', icon: <CreditCard className="h-4 w-4" /> },
];

export const IntegrationsPage: React.FC = () => {
  const [sarvamConfigured, setSarvamConfigured] = useState<boolean | null>(null);
  const [backendReachable, setBackendReachable] = useState<boolean | null>(null);
  const [drafts, setDrafts] = usePersistentState<Record<string, boolean>>('vayu_integration_drafts', {});
  const [configTarget, setConfigTarget] = useState<Integration | null>(null);
  const [modelsOpen, setModelsOpen] = useState(false);
  const [sipDomain, setSipDomain] = useState('');
  const [sipTransport, setSipTransport] = useState('TLS');
  const [webhookUrl, setWebhookUrl] = useState('');
  const [webhookEvents, setWebhookEvents] = useState<string[]>(['call.completed']);

  useEffect(() => {
    let cancelled = false;
    fetch(apiUrl('/'))
      .then((resp) => (resp.ok ? resp.json() : Promise.reject(new Error(String(resp.status)))))
      .then((data: { sarvam_api_key_configured?: boolean }) => {
        if (cancelled) return;
        setBackendReachable(true);
        setSarvamConfigured(Boolean(data.sarvam_api_key_configured));
      })
      .catch(() => {
        if (!cancelled) setBackendReachable(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const statusFor = (id: string): { label: string; variant: 'success' | 'warning' | 'neutral' | 'brand' } => {
    if (id === 'sarvam') {
      if (sarvamConfigured === null) return { label: 'Checking…', variant: 'neutral' };
      return sarvamConfigured ? { label: 'Connected', variant: 'success' } : { label: 'Key not set', variant: 'warning' };
    }
    if (id === 'razorpay') return { label: 'Not configured', variant: 'neutral' };
    if (drafts[id]) return { label: 'Draft saved', variant: 'brand' };
    return { label: 'Requires setup', variant: 'neutral' };
  };

  const openConfig = (integration: Integration) => {
    if (integration.id === 'sarvam') {
      setModelsOpen(true);
      return;
    }
    setConfigTarget(integration);
  };

  const saveConfig = () => {
    if (configTarget) {
      setDrafts((prev) => ({ ...prev, [configTarget.id]: true }));
      setConfigTarget(null);
    }
  };

  const categories: Integration['category'][] = ['AI models', 'Telephony', 'CRM', 'Messaging', 'Payments'];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Integrations"
        description="Connect telephony, CRM, payments and messaging to your voice workspace. Credentials are stored server-side."
        actions={<Badge variant={backendReachable ? 'success' : backendReachable === false ? 'warning' : 'neutral'} dot>{backendReachable ? 'Backend connected' : backendReachable === false ? 'Backend offline' : 'Checking backend…'}</Badge>}
      />

      <div className="rounded-lg border border-line bg-canvas/60 px-4 py-3 text-[11.5px] leading-relaxed text-muted">
        <span className="flex items-center gap-1.5 font-medium text-ink-700"><ShieldCheck className="h-3.5 w-3.5 text-brand-600" /> Credential handling</span>
        API keys and SIP secrets belong in the backend environment, never in this browser. The forms below only store non-secret connection details and are marked as drafts until the backend integration is wired.
      </div>

      {categories.map((category) => {
        const items = integrations.filter((i) => i.category === category);
        if (items.length === 0) return null;
        return (
          <div key={category}>
            <h2 className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-ink-400">{category}</h2>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {items.map((integration) => {
                const status = statusFor(integration.id);
                return (
                  <Card key={integration.id} className="flex flex-col p-4">
                    <div className="flex items-start justify-between gap-2">
                      <span className="flex h-8 w-8 items-center justify-center rounded-md border border-line bg-canvas text-ink-500">
                        {integration.icon}
                      </span>
                      <Badge variant={status.variant} dot>{status.label}</Badge>
                    </div>
                    <p className="mt-3 text-[13px] font-semibold text-ink-900">{integration.name}</p>
                    <p className="mt-1 flex-1 text-[11.5px] leading-relaxed text-muted">{integration.description}</p>
                    <div className="mt-3 flex items-center justify-between border-t border-line pt-2.5">
                      <span className="text-[9.5px] uppercase tracking-wide text-ink-300">{category}</span>
                      <Button size="sm" variant={integration.id === 'sarvam' ? 'subtle' : 'outline'} onClick={() => openConfig(integration)}>
                        {integration.id === 'sarvam' ? 'View models' : integration.id === 'razorpay' ? 'Setup details' : 'Configure'}
                      </Button>
                    </div>
                  </Card>
                );
              })}
            </div>
          </div>
        );
      })}

      {/* Configure integration */}
      <Modal
        open={!!configTarget}
        onClose={() => setConfigTarget(null)}
        title={configTarget ? `Configure ${configTarget.name}` : undefined}
        description="Non-secret connection details only."
        footer={
          <>
            <Button variant="outline" onClick={() => setConfigTarget(null)}>Cancel</Button>
            <Button onClick={saveConfig}>Save draft</Button>
          </>
        }
      >
        {configTarget && (
          <div className="space-y-4">
            {configTarget.category === 'Telephony' ? (
              <>
                <Field label="SIP domain / host" hint="e.g. sip.yourcarrier.in">
                  <Input value={sipDomain} onChange={(e) => setSipDomain(e.target.value)} placeholder="sip.yourcarrier.in" />
                </Field>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Transport">
                    <Select value={sipTransport} onChange={(e) => setSipTransport(e.target.value)}>
                      <option>TLS</option>
                      <option>TCP</option>
                      <option>UDP</option>
                    </Select>
                  </Field>
                  <Field label="Port">
                    <Input defaultValue="5061" className="font-mono" />
                  </Field>
                </div>
                <p className="rounded-md border border-line bg-canvas/60 p-3 text-[10.5px] leading-relaxed text-muted">
                  SIP username and password are configured on the backend in <code className="font-mono">.env</code> /
                  Integrations secrets. This draft is stored in your browser until the backend endpoint exists.
                </p>
              </>
            ) : configTarget.category === 'Messaging' ? (
              <>
                <Field label="Webhook endpoint" hint="HTTPS endpoint that receives call events.">
                  <Input value={webhookUrl} onChange={(e) => setWebhookUrl(e.target.value)} placeholder="https://yourcompany.com/hooks/vayu" />
                </Field>
                <div>
                  <p className="mb-1.5 text-[13px] font-medium text-ink-800">Events</p>
                  <div className="space-y-2">
                    {['call.completed', 'call.failed', 'transcript.ready', 'campaign.finished'].map((event) => (
                      <Checkbox
                        key={event}
                        checked={webhookEvents.includes(event)}
                        onChange={(e) =>
                          setWebhookEvents((prev) => (e.target.checked ? [...prev, event] : prev.filter((x) => x !== event)))
                        }
                        label={<span className="font-mono text-[11.5px]">{event}</span>}
                      />
                    ))}
                  </div>
                </div>
                <Field label="Signing secret" hint="Provided by the backend – never paste secrets in the browser.">
                  <Input disabled placeholder="Configured server-side" />
                </Field>
              </>
            ) : configTarget.category === 'CRM' ? (
              <>
                <Field label="API base URL" hint="Your CRM integration endpoint.">
                  <Input placeholder="https://api.hubspot.com" />
                </Field>
                <Field label="Access token" hint="Stored server-side in the backend environment.">
                  <Input disabled placeholder="Configured server-side" />
                </Field>
                <p className="rounded-md border border-line bg-canvas/60 p-3 text-[10.5px] leading-relaxed text-muted">
                  CRM field mapping and OAuth will be configured in the backend integration phase.
                </p>
              </>
            ) : (
              <div className="space-y-3 text-[12px] leading-relaxed text-ink-600">
                <p className="flex items-center gap-2 font-medium text-ink-800"><CreditCard className="h-4 w-4 text-brand-600" /> Razorpay setup</p>
                <p>
                  Add <code className="rounded bg-canvas px-1 font-mono text-[11px]">RAZORPAY_KEY_ID</code> and{' '}
                  <code className="rounded bg-canvas px-1 font-mono text-[11px]">RAZORPAY_KEY_SECRET</code> to the backend
                  environment to enable subscription checkout. Until then, plan changes are shown as an integration that
                  is not configured – no payment is simulated.
                </p>
                <div className="rounded-md border border-line bg-canvas/60 p-3 font-mono text-[10.5px] text-ink-500">
                  RAZORPAY_KEY_ID=rzp_live_…
                  <br />RAZORPAY_KEY_SECRET=…
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Sarvam models */}
      <Modal open={modelsOpen} onClose={() => setModelsOpen(false)} title="Sarvam AI models" description="Model catalogue used by the voice pipeline." size="lg">
        <div className="space-y-4">
          {[
            { title: 'Language models (LLM)', models: LLM_MODELS },
            { title: 'Speech to text (STT)', models: STT_MODELS },
            { title: 'Text to speech (TTS)', models: TTS_MODELS },
          ].map((group) => (
            <div key={group.title} className="rounded-lg border border-line">
              <p className="border-b border-line bg-canvas/50 px-3 py-2 text-[11px] font-semibold text-ink-700">{group.title}</p>
              <div className="divide-y divide-line">
                {group.models.map((m) => (
                  <div key={m.id} className="flex items-center justify-between gap-3 px-3 py-2.5">
                    <div>
                      <p className="text-[12px] font-medium text-ink-800">{m.name}</p>
                      <p className="text-[10.5px] text-muted">{m.description}</p>
                    </div>
                    <code className="rounded bg-canvas px-1.5 py-0.5 font-mono text-[10px] text-ink-500">{m.id}</code>
                  </div>
                ))}
              </div>
            </div>
          ))}
          <div className="flex items-center gap-2 rounded-md border border-line bg-canvas/60 p-3 text-[11px] text-muted">
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
            {sarvamConfigured ? 'Sarvam API key is configured on the backend.' : 'Sarvam API key is not configured on the backend yet.'}
          </div>
        </div>
      </Modal>
    </div>
  );
};
