import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Copy,
  FileCheck2,
  Info,
  Loader2,
  MoreHorizontal,
  Phone,
  PhoneForwarded,
  PhoneIncoming,
  PhoneOutgoing,
  Plus,
  Radio,
  Server,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import api from '../services/api';
import { useAgents } from '../context/AgentsContext';
import { PageHeader } from '../components/ui/PageHeader';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/Card';
import { Field, Input, RadioCard, Select } from '../components/ui/Form';
import { Modal } from '../components/ui/Modal';
import { PhoneStatusBadge } from '../components/ui/StatusBadge';
import { DataTable } from '../components/ui/Table';
import { Dropdown, DropdownItem, DropdownSeparator } from '../components/ui/Dropdown';
import type { PhoneNumber } from '../lib/types';
import { apiErrorMessage, formatDate } from '../lib/utils';

type CallState = 'idle' | 'dialing' | 'dispatched' | 'error';

interface DispatchResult {
  sessionId?: string;
  toNumber?: string;
  message?: string;
}

export const TelephonyPage: React.FC = () => {
  const { agents } = useAgents();
  const [numbers, setNumbers] = useState<PhoneNumber[]>([]);
  const [numbersLoading, setNumbersLoading] = useState(true);
  const [numbersError, setNumbersError] = useState<string | null>(null);

  const [targetNumber, setTargetNumber] = useState('');
  const [callerId, setCallerId] = useState('');
  const [agentId, setAgentId] = useState(agents[0]?.id ?? '');
  const [customerName, setCustomerName] = useState('');

  useEffect(() => {
    let cancelled = false;
    setNumbersLoading(true);
    api
      .get<PhoneNumber[]>('/telephony/numbers')
      .then((resp) => {
        if (cancelled) return;
        setNumbers(resp.data);
        setCallerId((prev) => prev || resp.data[0]?.number || '');
        setNumbersError(null);
      })
      .catch((err) => {
        if (!cancelled) setNumbersError(apiErrorMessage(err, 'Could not load phone numbers.'));
      })
      .finally(() => {
        if (!cancelled) setNumbersLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!agentId && agents[0]) setAgentId(agents[0].id);
  }, [agents, agentId]);

  const [callState, setCallState] = useState<CallState>('idle');
  const [callError, setCallError] = useState<string | null>(null);
  const [dispatch, setDispatch] = useState<DispatchResult | null>(null);

  const [addOpen, setAddOpen] = useState(false);
  const [connectionMethod, setConnectionMethod] = useState<'sarvam' | 'byot'>('sarvam');
  const [kycType, setKycType] = useState<'corporate' | 'individual'>('corporate');
  const [region, setRegion] = useState('080');
  const [byotProvider, setByotProvider] = useState('Exotel');
  const [byotNumber, setByotNumber] = useState('');
  const [sipDomain, setSipDomain] = useState('');
  const [releaseTarget, setReleaseTarget] = useState<PhoneNumber | null>(null);
  const [copied, setCopied] = useState<string | null>(null);

  const selectedAgent = agents.find((a) => a.id === agentId);

  const handleDispatch = async (e: React.FormEvent) => {
    e.preventDefault();
    const digits = targetNumber.replace(/\D/g, '');
    if (digits.length < 10 || digits.length > 13) {
      setCallState('error');
      setCallError('Enter a valid phone number with at least 10 digits (e.g. +91 98765 43210).');
      return;
    }
    if (callState === 'dialing') return;
    setCallState('dialing');
    setCallError(null);
    setDispatch(null);
    try {
      const resp = await api.post('/telephony/outbound-call', {
        to_number: targetNumber.trim(),
        from_number: callerId.replace(/\s/g, ''),
        agent_id: agentId,
        agent_name: selectedAgent?.name,
        language_code: selectedAgent?.language,
        customer_name: customerName.trim() || undefined,
      });
      setDispatch({
        sessionId: resp.data?.session_id,
        toNumber: resp.data?.to_number,
        message: resp.data?.message,
      });
      setCallState('dispatched');
    } catch (err) {
      const detail = (err as { response?: { data?: { detail?: unknown } } }).response?.data?.detail;
      const message =
        typeof detail === 'string'
          ? detail
          : detail && typeof detail === 'object'
            ? String(
                (detail as { message?: string; error?: string }).message ||
                  (detail as { error?: string }).error ||
                  'The call could not be dispatched.',
              )
            : (err as Error).message;
      setCallError(message);
      setCallState('error');
    }
  };

  const copyNumber = (num: string) => {
    navigator.clipboard?.writeText(num);
    setCopied(num);
    setTimeout(() => setCopied(null), 1500);
  };

  const addConnection = (e: React.FormEvent) => {
    e.preventDefault();
    const id = 'pn_' + Math.random().toString(36).slice(2, 8);
    const entry: PhoneNumber =
      connectionMethod === 'sarvam'
        ? {
            id,
            number: '',
            provider: 'Sarvam Vobiz',
            connectionType: `Sarvam Native DID · ${kycType === 'corporate' ? 'Corporate' : 'Individual'} KYC`,
            region: region === '080' ? 'Bangalore' : region === '022' ? 'Mumbai' : region === '011' ? 'Delhi NCR' : 'Toll-free',
            inbound: true,
            outbound: true,
            status: 'pending',
            createdAt: new Date().toISOString(),
          }
        : {
            id,
            number: byotNumber,
            provider: byotProvider,
            connectionType: `BYOT · SIP${sipDomain ? ` · ${sipDomain}` : ''}`,
            region: 'Custom',
            inbound: true,
            outbound: true,
            status: 'pending',
            createdAt: new Date().toISOString(),
          };
    setNumbers((prev) => [entry, ...prev]);
    setAddOpen(false);
    setByotNumber('');
    setSipDomain('');
  };

  const active = numbers.filter((n) => n.status === 'active');
  const inboundCount = numbers.filter((n) => n.inbound).length;
  const outboundCount = numbers.filter((n) => n.outbound).length;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Phone numbers & telephony"
        description="Manage Indian DID numbers and SIP connections, assign inbound agents and run outbound test calls."
        actions={
          <Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => setAddOpen(true)}>
            Add connection
          </Button>
        }
      />

      <div className="grid gap-3 sm:grid-cols-3">
        {[
          { label: 'Active numbers', value: active.length, icon: Phone, hint: `${numbers.length - active.length} pending` },
          { label: 'Inbound enabled', value: inboundCount, icon: PhoneIncoming, hint: 'Routed to agents' },
          { label: 'Outbound enabled', value: outboundCount, icon: PhoneOutgoing, hint: 'Available as caller ID' },
        ].map((s) => {
          const Icon = s.icon;
          return (
            <div key={s.label} className="flex items-center justify-between rounded-lg border border-line bg-white px-4 py-3">
              <div>
                <p className="text-[11px] text-muted">{s.label}</p>
                <p className="num mt-0.5 text-lg font-semibold text-ink-900">{s.value}</p>
                <p className="text-[10px] text-ink-400">{s.hint}</p>
              </div>
              <span className="flex h-8 w-8 items-center justify-center rounded-md border border-line bg-canvas text-ink-500">
                <Icon className="h-4 w-4" />
              </span>
            </div>
          );
        })}
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        {/* Dialer */}
        <Card className="lg:col-span-5">
          <CardHeader>
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-md bg-brand-50 text-brand-600">
                <PhoneForwarded className="h-4 w-4" />
              </span>
              <div>
                <CardTitle>Outbound test call</CardTitle>
                <CardDescription>Place a real call through the Sarvam gateway.</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <form onSubmit={handleDispatch} className="space-y-4">
              <Field label="Target mobile number" htmlFor="to-number" required hint="Use your own phone to hear the agent live.">
                <Input
                  id="to-number"
                  type="tel"
                  placeholder="+91 98765 43210"
                  value={targetNumber}
                  onChange={(e) => setTargetNumber(e.target.value)}
                  className="font-mono"
                />
              </Field>

              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Caller ID" htmlFor="caller-id">
                  <Select id="caller-id" value={callerId} onChange={(e) => setCallerId(e.target.value)} className="font-mono text-xs">
                    {numbers.filter((n) => n.number).map((n) => (
                      <option key={n.id} value={n.number}>
                        {n.number} · {n.provider}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label="Voice agent" htmlFor="dial-agent">
                  <Select id="dial-agent" value={agentId} onChange={(e) => setAgentId(e.target.value)}>
                    {agents.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name}
                      </option>
                    ))}
                  </Select>
                </Field>
              </div>

              <Field label="Customer name" htmlFor="customer-name" hint="Sent only when the agent defines a customer_name variable.">
                <Input
                  id="customer-name"
                  placeholder="Rajesh Kumar"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                />
              </Field>

              <Button type="submit" className="w-full" size="lg" disabled={callState === 'dialing' || !targetNumber.trim()} leftIcon={callState === 'dialing' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Phone className="h-4 w-4" />}>
                {callState === 'dialing' ? 'Connecting to carrier…' : 'Call number now'}
              </Button>
            </form>

            {/* status timeline */}
            <div className="rounded-lg border border-line bg-canvas/50 p-3">
              <p className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-ink-400">Dispatch status</p>
              <ol className="space-y-1.5 text-[11px]">
                {[
                  { label: 'Request prepared', done: callState !== 'idle', active: false },
                  { label: 'Carrier handshake', done: callState === 'dispatched', active: callState === 'dialing' },
                  { label: 'Call dispatched', done: callState === 'dispatched', active: false },
                ].map((s) => (
                  <li key={s.label} className="flex items-center gap-2">
                    {s.done ? (
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                    ) : s.active ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-brand-500" />
                    ) : (
                      <span className="h-3.5 w-3.5 rounded-full border border-ink-200" />
                    )}
                    <span className={s.done ? 'text-ink-700' : s.active ? 'font-medium text-ink-900' : 'text-ink-400'}>{s.label}</span>
                  </li>
                ))}
              </ol>
            </div>

            {callState === 'dispatched' && dispatch && (
              <div className="rounded-lg border border-emerald-100 bg-emerald-50 p-3 text-[11.5px] text-emerald-800">
                <p className="flex items-center gap-1.5 font-medium">
                  <CheckCircle2 className="h-3.5 w-3.5" /> Call dispatched to {dispatch.toNumber || targetNumber}
                </p>
                {dispatch.sessionId && <p className="mt-1 font-mono text-[10px] text-emerald-600">Attempt ID: {dispatch.sessionId}</p>}
                <Link to="/call-logs" className="mt-2 inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 hover:text-emerald-800">
                  Monitor in call history <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
            )}

            {callState === 'error' && callError && (
              <div className="flex items-start gap-2 rounded-lg border border-red-100 bg-red-50 p-3 text-[11.5px] leading-relaxed text-red-700">
                <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>{callError}</span>
              </div>
            )}

            <p className="flex items-start gap-1.5 text-[10px] leading-relaxed text-ink-400">
              <ShieldCheck className="mt-0.5 h-3 w-3 shrink-0" />
              Calls are placed server-side with your Sarvam credentials. The API key never reaches the browser.
            </p>
          </CardContent>
        </Card>

        {/* Numbers */}
        <Card className="min-w-0 lg:col-span-7">
          <CardHeader>
            <div>
              <CardTitle>Phone connections</CardTitle>
              <CardDescription>Inbound routing and caller ID pool for this workspace.</CardDescription>
            </div>
            <Badge variant="outline">{numbers.length} lines</Badge>
          </CardHeader>
          {numbersError && (
            <div className="mx-5 mt-3 flex items-center gap-2 rounded-md border border-amber-100 bg-amber-50 px-3 py-2 text-[11px] text-amber-800">
              <AlertCircle className="h-3 w-3 shrink-0" /> {numbersError}
            </div>
          )}
          {numbersLoading && (
            <div className="flex items-center gap-2 px-5 py-3 text-[11px] text-muted">
              <Loader2 className="h-3 w-3 animate-spin" /> Loading phone connections…
            </div>
          )}
          <DataTable<PhoneNumber>
            rows={numbers}
            rowKey={(n) => n.id}
            empty={<p className="px-5 py-10 text-center text-xs text-muted">No phone numbers yet. Add a connection to get started.</p>}
            columns={[
              {
                key: 'number',
                header: 'Number',
                render: (n) => (
                  <div className="flex items-center gap-2">
                    <div className="min-w-0">
                      <p className="font-mono text-[12px] font-medium text-ink-900">{n.number || 'Awaiting allocation'}</p>
                      <p className="text-[10px] text-muted">{n.connectionType}</p>
                    </div>
                    {n.number && (
                      <button onClick={() => copyNumber(n.number)} className="text-ink-300 hover:text-ink-600" title="Copy number">
                        {copied === n.number ? <CheckCircle2 className="h-3 w-3 text-emerald-500" /> : <Copy className="h-3 w-3" />}
                      </button>
                    )}
                  </div>
                ),
              },
              {
                key: 'agent',
                header: 'Inbound agent',
                render: (n) => {
                  const agent = agents.find((a) => a.id === n.assignedAgentId);
                  return agent ? (
                    <span className="text-[11px] text-ink-600">{agent.name}</span>
                  ) : (
                    <span className="text-[11px] text-ink-300">Unassigned</span>
                  );
                },
              },
              {
                key: 'routing',
                header: 'Routing',
                render: (n) => (
                  <div className="flex gap-1">
                    {n.inbound && <Badge variant="outline" className="px-1.5">In</Badge>}
                    {n.outbound && <Badge variant="outline" className="px-1.5">Out</Badge>}
                  </div>
                ),
              },
              {
                key: 'status',
                header: 'Status',
                render: (n) => <PhoneStatusBadge status={n.status} />,
              },
              {
                key: 'actions',
                header: '',
                headerClassName: 'text-right',
                className: 'text-right',
                render: (n) => (
                  <Dropdown
                    width="w-44"
                    trigger={
                      <button className="rounded-md p-1.5 text-ink-400 hover:bg-ink-50 hover:text-ink-700" aria-label="Number actions">
                        <MoreHorizontal className="h-4 w-4" />
                      </button>
                    }
                  >
                    {(close) => (
                      <>
                        {n.number && (
                          <DropdownItem icon={<Copy className="h-4 w-4" />} onClick={() => { copyNumber(n.number); close(); }}>
                            Copy number
                          </DropdownItem>
                        )}
                        <DropdownItem icon={<Radio className="h-4 w-4" />} onClick={close}>
                          Edit routing
                        </DropdownItem>
                        <DropdownSeparator />
                        <DropdownItem danger icon={<Trash2 className="h-4 w-4" />} onClick={() => { setReleaseTarget(n); close(); }}>
                          Release number
                        </DropdownItem>
                      </>
                    )}
                  </Dropdown>
                ),
              },
            ]}
          />

          <CardContent className="space-y-3 border-t border-line">
            <div className="flex items-start gap-2.5 rounded-lg border border-line bg-canvas/60 p-3">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ink-400" />
              <div className="text-[11px] leading-relaxed text-muted">
                <p className="font-medium text-ink-700">How inbound testing works</p>
                <p className="mt-0.5">
                  Dial an active number from your phone. The carrier connects over SIP and the assigned agent answers
                  with its welcome message. Numbers marked <em>pending</em> are not live until carrier KYC completes.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Add connection modal */}
      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Add telephony connection"
        description="Rent a managed Sarvam number or connect your own carrier over SIP."
        footer={
          <>
            <Button variant="outline" onClick={() => setAddOpen(false)}>Cancel</Button>
            <Button onClick={addConnection} leftIcon={<Plus className="h-3.5 w-3.5" />}>
              {connectionMethod === 'sarvam' ? 'Request number' : 'Connect SIP'}
            </Button>
          </>
        }
      >
        <form onSubmit={addConnection} className="space-y-4">
          <div className="grid gap-2.5 sm:grid-cols-2">
            <RadioCard
              selected={connectionMethod === 'sarvam'}
              onClick={() => setConnectionMethod('sarvam')}
              title="Sarvam managed"
              description="Vobiz carrier · instant KYC review"
              icon={<Phone className="h-4 w-4" />}
            />
            <RadioCard
              selected={connectionMethod === 'byot'}
              onClick={() => setConnectionMethod('byot')}
              title="Bring your own"
              description="SIP trunk from any carrier"
              icon={<Server className="h-4 w-4" />}
            />
          </div>

          {connectionMethod === 'sarvam' ? (
            <>
              <Field label="KYC type">
                <div className="grid grid-cols-2 gap-2">
                  {(['corporate', 'individual'] as const).map((type) => (
                    <button
                      key={type}
                      type="button"
                      onClick={() => setKycType(type)}
                      className={`rounded-md border px-3 py-2 text-[11.5px] font-medium capitalize ${
                        kycType === type ? 'border-brand-500 bg-brand-50 text-brand-700' : 'border-line text-ink-600 hover:bg-ink-50'
                      }`}
                    >
                      {type}
                    </button>
                  ))}
                </div>
              </Field>
              <Field label="Region & prefix">
                <Select value={region} onChange={(e) => setRegion(e.target.value)}>
                  <option value="080">Bangalore (080)</option>
                  <option value="022">Mumbai (022)</option>
                  <option value="011">Delhi NCR (011)</option>
                  <option value="1800">Toll-free (1800)</option>
                </Select>
              </Field>
              <div className="flex items-start gap-2 rounded-md border border-line bg-canvas/60 p-3 text-[10.5px] leading-relaxed text-muted">
                <FileCheck2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ink-400" />
                Number allocation completes after carrier KYC. You can assign an agent and routing before the number
                goes live.
              </div>
            </>
          ) : (
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Provider">
                  <Select value={byotProvider} onChange={(e) => setByotProvider(e.target.value)}>
                    {['Exotel', 'Plivo', 'Twilio', 'Tata Smartflo', 'Other'].map((p) => (
                      <option key={p} value={p}>{p}</option>
                    ))}
                  </Select>
                </Field>
                <Field label="Phone number" required>
                  <Input
                    value={byotNumber}
                    onChange={(e) => setByotNumber(e.target.value)}
                    placeholder="+91 80 4123 4567"
                    className="font-mono"
                    required
                  />
                </Field>
              </div>
              <Field label="SIP domain / trunk" hint="e.g. sip.exotel.in – credentials are stored on the backend.">
                <Input value={sipDomain} onChange={(e) => setSipDomain(e.target.value)} placeholder="sip.yourcarrier.in" />
              </Field>
              <div className="flex items-start gap-2 rounded-md border border-line bg-canvas/60 p-3 text-[10.5px] leading-relaxed text-muted">
                <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ink-400" />
                SIP username and secret are configured server-side in Integrations, never in this form.
              </div>
            </>
          )}
        </form>
      </Modal>

      {/* Release number */}
      <Modal
        open={!!releaseTarget}
        onClose={() => setReleaseTarget(null)}
        title="Release phone number"
        footer={
          <>
            <Button variant="outline" onClick={() => setReleaseTarget(null)}>Cancel</Button>
            <Button
              variant="danger"
              onClick={() => {
                if (releaseTarget) setNumbers((prev) => prev.filter((n) => n.id !== releaseTarget.id));
                setReleaseTarget(null);
              }}
            >
              Release number
            </Button>
          </>
        }
      >
        <p className="text-sm text-ink-600">
          Release <strong className="font-mono text-ink-900">{releaseTarget?.number || 'this pending connection'}</strong>?
          Inbound calls to this number will stop immediately.
        </p>
      </Modal>
    </div>
  );
};
