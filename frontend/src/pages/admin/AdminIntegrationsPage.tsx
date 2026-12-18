import React, { useState } from 'react';
import { CheckCircle2, Copy, Globe, KeyRound, Plus, Server, Trash2, Webhook } from 'lucide-react';
import { usePersistentState } from '../../hooks/usePersistentState';
import { PageHeader } from '../../components/ui/PageHeader';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/Card';
import { DataTable } from '../../components/ui/Table';
import { Modal } from '../../components/ui/Modal';
import { Checkbox, Field, Input } from '../../components/ui/Form';
import { formatDate } from '../../lib/utils';
import { apiUrl } from '../../lib/utils';

interface ApiKey {
  id: string;
  name: string;
  prefix: string;
  scopes: string[];
  createdAt: string;
  lastUsed: string;
  status: 'active' | 'revoked';
}

interface WebhookEndpoint {
  id: string;
  url: string;
  events: string[];
  status: 'active' | 'failing' | 'disabled';
  lastDelivery: string;
}

const seedKeys: ApiKey[] = [
  { id: 'key_1', name: 'Production server', prefix: 'vayu_live_9f2k', scopes: ['agents:read', 'calls:read'], createdAt: '2026-06-12T05:00:00Z', lastUsed: '2026-12-18T04:12:00Z', status: 'active' },
  { id: 'key_2', name: 'Analytics sync', prefix: 'vayu_live_4m8q', scopes: ['analytics:read'], createdAt: '2026-09-02T09:30:00Z', lastUsed: '2026-12-17T18:22:00Z', status: 'active' },
  { id: 'key_3', name: 'Legacy integration', prefix: 'vayu_test_1a7c', scopes: ['calls:read'], createdAt: '2025-12-01T10:00:00Z', lastUsed: '2026-10-04T11:00:00Z', status: 'revoked' },
];

const seedWebhooks: WebhookEndpoint[] = [
  { id: 'wh_1', url: 'https://meridianfinserv.in/hooks/vayu', events: ['call.completed', 'transcript.ready'], status: 'active', lastDelivery: '2026-12-18T04:30:00Z' },
  { id: 'wh_2', url: 'https://urbankart.com/api/vayu-events', events: ['call.failed', 'campaign.finished'], status: 'failing', lastDelivery: '2026-12-17T16:00:00Z' },
];

export const AdminIntegrationsPage: React.FC = () => {
  const [keys, setKeys] = usePersistentState<ApiKey[]>('vayu_admin_api_keys_v1', seedKeys);
  const [webhooks, setWebhooks] = usePersistentState<WebhookEndpoint[]>('vayu_admin_webhooks_v1', seedWebhooks);
  const [keyModal, setKeyModal] = useState(false);
  const [keyName, setKeyName] = useState('');
  const [keyScopes, setKeyScopes] = useState<string[]>(['agents:read']);
  const [generatedKey, setGeneratedKey] = useState<string | null>(null);
  const [webhookModal, setWebhookModal] = useState(false);
  const [webhookUrl, setWebhookUrl] = useState('');
  const [copied, setCopied] = useState<string | null>(null);

  const copy = (text: string, id: string) => {
    navigator.clipboard?.writeText(text);
    setCopied(id);
    setTimeout(() => setCopied(null), 1500);
  };

  const createKey = () => {
    const token = `vayu_live_${Math.random().toString(36).slice(2, 10)}${Math.random().toString(36).slice(2, 10)}`;
    setKeys((prev) => [
      { id: 'key_' + Math.random().toString(36).slice(2, 8), name: keyName || 'Untitled key', prefix: token.slice(0, 13), scopes: keyScopes, createdAt: new Date().toISOString(), lastUsed: '—', status: 'active' },
      ...prev,
    ]);
    setGeneratedKey(token);
    setKeyName('');
  };

  return (
    <div className="space-y-5">
      <PageHeader title="API & integrations" description="Programmatic access, webhook delivery and platform service credentials." />

      <Card>
        <CardHeader>
          <div>
            <CardTitle>API access</CardTitle>
            <CardDescription>Base URL for the Vayu Voice API.</CardDescription>
          </div>
          <Globe className="h-4 w-4 text-ink-300" />
        </CardHeader>
        <CardContent>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <code className="flex-1 rounded-md border border-line bg-canvas px-3 py-2 font-mono text-[11.5px] text-ink-700">{apiUrl('/api')}</code>
            <Button variant="outline" size="sm" leftIcon={copied === 'base' ? <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />} onClick={() => copy(apiUrl('/api'), 'base')}>
              {copied === 'base' ? 'Copied' : 'Copy'}
            </Button>
          </div>
          <p className="mt-2 text-[10.5px] text-ink-400">Authenticate with a bearer API key. Keys are issued per workspace and scoped.</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div>
            <CardTitle>API keys</CardTitle>
            <CardDescription>Used by server integrations to call the platform.</CardDescription>
          </div>
          <Button size="sm" leftIcon={<Plus className="h-3.5 w-3.5" />} onClick={() => { setGeneratedKey(null); setKeyModal(true); }}>Create key</Button>
        </CardHeader>
        <DataTable<ApiKey>
          rows={keys}
          rowKey={(k) => k.id}
          dense
          columns={[
            { key: 'name', header: 'Name', render: (k) => <div><p className="text-[11.5px] font-medium text-ink-800">{k.name}</p><p className="font-mono text-[10px] text-muted">{k.prefix}••••••••</p></div> },
            { key: 'scopes', header: 'Scopes', render: (k) => <div className="flex flex-wrap gap-1">{k.scopes.map((s) => <Badge key={s} variant="outline" className="font-mono text-[9px]">{s}</Badge>)}</div> },
            { key: 'created', header: 'Created', render: (k) => <span className="text-[10.5px] text-muted">{formatDate(k.createdAt)}</span> },
            { key: 'lastUsed', header: 'Last used', render: (k) => <span className="text-[10.5px] text-muted">{k.lastUsed === '—' ? '—' : formatDate(k.lastUsed)}</span> },
            { key: 'status', header: 'Status', render: (k) => k.status === 'active' ? <Badge variant="success" dot>Active</Badge> : <Badge variant="neutral" dot>Revoked</Badge> },
            {
              key: 'actions',
              header: '',
              headerClassName: 'text-right',
              className: 'text-right',
              render: (k) =>
                k.status === 'active' ? (
                  <Button variant="ghost" size="sm" onClick={() => setKeys((prev) => prev.map((x) => (x.id === k.id ? { ...x, status: 'revoked' } : x)))} leftIcon={<Trash2 className="h-3 w-3" />}>
                    Revoke
                  </Button>
                ) : null,
            },
          ]}
        />
      </Card>

      <Card>
        <CardHeader>
          <div>
            <CardTitle>Webhook endpoints</CardTitle>
            <CardDescription>Receive call events at your own HTTPS endpoint.</CardDescription>
          </div>
          <Button size="sm" variant="outline" leftIcon={<Plus className="h-3.5 w-3.5" />} onClick={() => setWebhookModal(true)}>Add endpoint</Button>
        </CardHeader>
        <DataTable<WebhookEndpoint>
          rows={webhooks}
          rowKey={(w) => w.id}
          dense
          columns={[
            { key: 'url', header: 'Endpoint', render: (w) => <span className="font-mono text-[11px] text-ink-700">{w.url}</span> },
            { key: 'events', header: 'Events', render: (w) => <div className="flex flex-wrap gap-1">{w.events.map((e) => <Badge key={e} variant="outline" className="font-mono text-[9px]">{e}</Badge>)}</div> },
            { key: 'status', header: 'Status', render: (w) => w.status === 'active' ? <Badge variant="success" dot>Active</Badge> : w.status === 'failing' ? <Badge variant="danger" dot>Failing</Badge> : <Badge variant="neutral" dot>Disabled</Badge> },
            { key: 'last', header: 'Last delivery', render: (w) => <span className="text-[10.5px] text-muted">{formatDate(w.lastDelivery)}</span> },
            {
              key: 'actions',
              header: '',
              headerClassName: 'text-right',
              className: 'text-right',
              render: (w) => (
                <Button variant="ghost" size="sm" onClick={() => setWebhooks((prev) => prev.filter((x) => x.id !== w.id))} leftIcon={<Trash2 className="h-3 w-3" />}>
                  Remove
                </Button>
              ),
            },
          ]}
        />
      </Card>

      <Card>
        <CardHeader>
          <div>
            <CardTitle>Service credentials</CardTitle>
            <CardDescription>Where each provider secret lives. Values are never shown in the console.</CardDescription>
          </div>
          <Server className="h-4 w-4 text-ink-300" />
        </CardHeader>
        <CardContent className="divide-y divide-line">
          {[
            { name: 'Sarvam AI', detail: 'SARVAM_API_KEY · backend environment', status: <Badge variant="success" dot>Server-managed</Badge> },
            { name: 'Telephony (Sarvam Vobiz)', detail: 'SARVAM_ORG_ID · SARVAM_WORKSPACE_ID · connection ID', status: <Badge variant="success" dot>Server-managed</Badge> },
            { name: 'Razorpay', detail: 'RAZORPAY_KEY_ID · RAZORPAY_KEY_SECRET', status: <Badge variant="warning" dot>Not configured</Badge> },
            { name: 'PostgreSQL', detail: 'DATABASE_URL · backend environment', status: <Badge variant="success" dot>Server-managed</Badge> },
          ].map((s) => (
            <div key={s.name} className="flex flex-col justify-between gap-1 py-2.5 sm:flex-row sm:items-center">
              <div>
                <p className="text-[11.5px] font-medium text-ink-800">{s.name}</p>
                <p className="font-mono text-[9.5px] text-ink-400">{s.detail}</p>
              </div>
              {s.status}
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Create key */}
      <Modal
        open={keyModal}
        onClose={() => setKeyModal(false)}
        title={generatedKey ? 'API key created' : 'Create API key'}
        footer={
          generatedKey ? (
            <Button onClick={() => setKeyModal(false)}>Done</Button>
          ) : (
            <>
              <Button variant="outline" onClick={() => setKeyModal(false)}>Cancel</Button>
              <Button onClick={createKey} disabled={!keyName.trim() || keyScopes.length === 0}>Create key</Button>
            </>
          )
        }
      >
        {generatedKey ? (
          <div className="space-y-3">
            <p className="text-[12px] text-ink-600">Copy this key now – it will not be shown again.</p>
            <div className="flex items-center gap-2 rounded-md border border-line bg-canvas p-3">
              <code className="flex-1 break-all font-mono text-[11px] text-ink-800">{generatedKey}</code>
              <Button variant="ghost" size="sm" onClick={() => copy(generatedKey, 'new')}>
                {copied === 'new' ? <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
              </Button>
            </div>
            <p className="rounded-md border border-amber-100 bg-amber-50 p-2.5 text-[10.5px] leading-relaxed text-amber-800">
              This key is stored in the admin preview only. It becomes usable once the backend key-issuance endpoint is connected.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            <Field label="Key name" required>
              <Input value={keyName} onChange={(e) => setKeyName(e.target.value)} placeholder="e.g. Production server" autoFocus />
            </Field>
            <div>
              <p className="mb-1.5 text-[13px] font-medium text-ink-800">Scopes</p>
              <div className="space-y-2">
                {['agents:read', 'agents:write', 'calls:read', 'calls:write', 'analytics:read', 'admin:read'].map((scope) => (
                  <Checkbox
                    key={scope}
                    checked={keyScopes.includes(scope)}
                    onChange={(e) => setKeyScopes((prev) => (e.target.checked ? [...prev, scope] : prev.filter((s) => s !== scope)))}
                    label={<span className="font-mono text-[11px]">{scope}</span>}
                  />
                ))}
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Add webhook */}
      <Modal
        open={webhookModal}
        onClose={() => setWebhookModal(false)}
        title="Add webhook endpoint"
        footer={
          <>
            <Button variant="outline" onClick={() => setWebhookModal(false)}>Cancel</Button>
            <Button
              disabled={!/^https:\/\//.test(webhookUrl)}
              onClick={() => {
                setWebhooks((prev) => [
                  { id: 'wh_' + Math.random().toString(36).slice(2, 8), url: webhookUrl, events: ['call.completed'], status: 'active', lastDelivery: '—' },
                  ...prev,
                ]);
                setWebhookUrl('');
                setWebhookModal(false);
              }}
            >
              Add endpoint
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <Field label="Endpoint URL" required hint="Must be HTTPS.">
            <Input value={webhookUrl} onChange={(e) => setWebhookUrl(e.target.value)} placeholder="https://yourcompany.com/hooks/vayu" />
          </Field>
          <p className="flex items-start gap-1.5 rounded-md border border-line bg-canvas/60 p-3 text-[10.5px] leading-relaxed text-muted">
            <Webhook className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            Signature verification uses a server-side secret. Event selection can be edited after creation.
          </p>
        </div>
      </Modal>
    </div>
  );
};
