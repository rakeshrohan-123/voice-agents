import React, { useMemo, useRef, useState } from 'react';
import {
  Download,
  FileText,
  Megaphone,
  MoreHorizontal,
  Pause,
  Play,
  Plus,
  Search,
  Trash2,
  Upload,
  Users,
} from 'lucide-react';
import { useAgents } from '../context/AgentsContext';
import { usePersistentState } from '../hooks/usePersistentState';
import { PageHeader } from '../components/ui/PageHeader';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/Card';
import { Field, Input, RadioCard, Select } from '../components/ui/Form';
import { Modal } from '../components/ui/Modal';
import { Tabs } from '../components/ui/Tabs';
import { EmptyState } from '../components/ui/EmptyState';
import { CampaignStatusBadge } from '../components/ui/StatusBadge';
import { Progress } from '../components/ui/Progress';
import { Dropdown, DropdownItem, DropdownSeparator } from '../components/ui/Dropdown';
import { seedCampaigns } from '../lib/demo-data';
import type { Campaign } from '../lib/types';
import { formatDateTime, formatNumber } from '../lib/utils';

export const CampaignsPage: React.FC = () => {
  const { agents } = useAgents();
  const [campaigns, setCampaigns] = usePersistentState<Campaign[]>('vayu_campaigns_v1', seedCampaigns);
  const [filter, setFilter] = useState('all');
  const [query, setQuery] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [detail, setDetail] = useState<Campaign | null>(null);

  // form
  const [name, setName] = useState('');
  const [agentId, setAgentId] = useState(agents[0]?.id ?? '');
  const [scheduleType, setScheduleType] = useState<'now' | 'scheduled'>('now');
  const [scheduledAt, setScheduledAt] = useState('');
  const [concurrency, setConcurrency] = useState('10');
  const [contacts, setContacts] = useState<{ fileName: string; count: number } | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const counts = useMemo(
    () => ({
      all: campaigns.length,
      running: campaigns.filter((c) => c.status === 'running').length,
      scheduled: campaigns.filter((c) => c.status === 'scheduled').length,
      completed: campaigns.filter((c) => c.status === 'completed').length,
    }),
    [campaigns],
  );

  const filtered = campaigns.filter((c) => {
    const matchesStatus = filter === 'all' || c.status === filter;
    const matchesQuery = !query || c.name.toLowerCase().includes(query.toLowerCase());
    return matchesStatus && matchesQuery;
  });

  const onCsv = (file: File | undefined) => {
    if (!file) return;
    setFileError(null);
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result ?? '');
      const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
      const count = Math.max(0, lines.length - 1); // header row
      if (count === 0) {
        setFileError('The file appears to be empty or has only a header row.');
        setContacts(null);
        return;
      }
      setContacts({ fileName: file.name, count });
    };
    reader.onerror = () => setFileError('Could not read that file. Try a UTF-8 CSV.');
    reader.readAsText(file);
  };

  const launch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const agent = agents.find((a) => a.id === agentId);
    const campaign: Campaign = {
      id: 'camp_' + Math.random().toString(36).slice(2, 8),
      name: name.trim(),
      agentId,
      language: agent?.language ?? 'hi-IN',
      status: scheduleType === 'now' ? 'running' : 'scheduled',
      totalContacts: contacts?.count ?? 0,
      completedCalls: 0,
      connectedCalls: 0,
      scheduledAt: scheduleType === 'now' ? new Date().toISOString() : new Date(scheduledAt).toISOString(),
      createdAt: new Date().toISOString(),
    };
    setCampaigns((prev) => [campaign, ...prev]);
    setCreateOpen(false);
    setName('');
    setContacts(null);
    setScheduledAt('');
  };

  const downloadSampleCSV = () => {
    const csv =
      'Name,PhoneNumber,Language,CustomContext,AmountDue\n' +
      'Rajesh Kumar,+919876543210,hi-IN,Loan account 1092,4500\n' +
      'Ananya Sharma,+919445123456,en-IN,Delivery order 892,1299\n' +
      'Murugan S,+919884012345,ta-IN,OMR villa enquiry,0\n';
    const link = document.createElement('a');
    link.href = 'data:text/csv;charset=utf-8,' + encodeURIComponent(csv);
    link.download = 'vayu_contacts_sample.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const setStatus = (id: string, status: Campaign['status']) =>
    setCampaigns((prev) => prev.map((c) => (c.id === id ? { ...c, status } : c)));

  return (
    <div className="space-y-5">
      <PageHeader
        title="Campaigns"
        description="Run outbound calling at scale with contact lists, scheduling and per-campaign progress."
        actions={
          <>
            <Button variant="outline" leftIcon={<Download className="h-3.5 w-3.5" />} onClick={downloadSampleCSV}>
              Sample CSV
            </Button>
            <Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => setCreateOpen(true)}>
              Create campaign
            </Button>
          </>
        }
      />

      <div className="grid gap-3 sm:grid-cols-4">
        {[
          { label: 'Total campaigns', value: counts.all, hint: 'All time' },
          { label: 'Running now', value: counts.running, hint: 'Dispatching calls' },
          { label: 'Scheduled', value: counts.scheduled, hint: 'Queued to start' },
          { label: 'Completed', value: counts.completed, hint: 'Finished runs' },
        ].map((k) => (
          <div key={k.label} className="rounded-lg border border-line bg-white px-4 py-3">
            <p className="text-[11px] text-muted">{k.label}</p>
            <p className="num mt-0.5 text-lg font-semibold text-ink-900">{k.value}</p>
            <p className="text-[10px] text-ink-400">{k.hint}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Tabs
          variant="pill"
          value={filter}
          onChange={setFilter}
          items={[
            { id: 'all', label: 'All', count: counts.all },
            { id: 'running', label: 'Running', count: counts.running },
            { id: 'scheduled', label: 'Scheduled', count: counts.scheduled },
            { id: 'completed', label: 'Completed', count: counts.completed },
          ]}
        />
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-400" />
          <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search campaigns…" className="h-9 w-full pl-8 text-xs sm:w-64" />
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Megaphone className="h-5 w-5" />}
          title="No campaigns found"
          description="Create an outbound campaign with a contact CSV, or adjust the filters."
          action={<Button onClick={() => setCreateOpen(true)} leftIcon={<Plus className="h-4 w-4" />}>Create campaign</Button>}
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((campaign) => {
            const agent = agents.find((a) => a.id === campaign.agentId);
            const pct = campaign.totalContacts ? Math.round((campaign.completedCalls / campaign.totalContacts) * 100) : 0;
            return (
              <Card key={campaign.id} className="p-4 sm:p-5">
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-[13.5px] font-semibold text-ink-900">{campaign.name}</h3>
                      <CampaignStatusBadge status={campaign.status} />
                    </div>
                    <p className="mt-0.5 text-[11.5px] text-muted">
                      {agent?.name ?? 'Unassigned agent'} · {formatDateTime(campaign.scheduledAt)}
                    </p>
                  </div>
                  <div className="flex items-center gap-4 text-right">
                    <div>
                      <p className="text-[9.5px] uppercase tracking-wide text-ink-400">Uploaded</p>
                      <p className="num text-[12px] font-semibold text-ink-800">{formatNumber(campaign.totalContacts)}</p>
                    </div>
                    <div>
                      <p className="text-[9.5px] uppercase tracking-wide text-ink-400">Connected</p>
                      <p className="num text-[12px] font-semibold text-emerald-600">{formatNumber(campaign.connectedCalls)}</p>
                    </div>
                    <Button variant="ghost" size="sm" onClick={() => setDetail(campaign)}>Details</Button>
                    <Dropdown
                      width="w-44"
                      trigger={
                        <button className="rounded-md p-1.5 text-ink-400 hover:bg-ink-50 hover:text-ink-700" aria-label="Campaign actions">
                          <MoreHorizontal className="h-4 w-4" />
                        </button>
                      }
                    >
                      {(close) => (
                        <>
                          {campaign.status === 'running' ? (
                            <DropdownItem icon={<Pause className="h-4 w-4" />} onClick={() => { setStatus(campaign.id, 'paused'); close(); }}>Pause campaign</DropdownItem>
                          ) : (
                            <DropdownItem icon={<Play className="h-4 w-4" />} onClick={() => { setStatus(campaign.id, 'running'); close(); }}>Resume campaign</DropdownItem>
                          )}
                          <DropdownSeparator />
                          <DropdownItem danger icon={<Trash2 className="h-4 w-4" />} onClick={() => { setCampaigns((prev) => prev.filter((c) => c.id !== campaign.id)); close(); }}>
                            Delete
                          </DropdownItem>
                        </>
                      )}
                    </Dropdown>
                  </div>
                </div>
                <div className="mt-3">
                  <div className="mb-1 flex items-center justify-between text-[10.5px] text-muted">
                    <span>Dispatch progress</span>
                    <span className="num font-medium text-ink-700">{campaign.completedCalls} / {campaign.totalContacts || '—'} ({pct}%)</span>
                  </div>
                  <Progress value={pct} tone={campaign.status === 'completed' ? 'success' : campaign.status === 'running' ? 'brand' : 'ink'} size="sm" />
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Create campaign */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create campaign"
        description="Upload contacts, pick an agent and choose when to start dialing."
        footer={
          <>
            <Button variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button disabled={!name.trim()} onClick={launch} leftIcon={<Megaphone className="h-3.5 w-3.5" />}>
              {scheduleType === 'now' ? 'Launch campaign' : 'Schedule campaign'}
            </Button>
          </>
        }
      >
        <form onSubmit={launch} className="space-y-4">
          <Field label="Campaign name" required>
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Q4 EMI reminder drive" autoFocus />
          </Field>

          <Field label="Voice agent">
            <Select value={agentId} onChange={(e) => setAgentId(e.target.value)}>
              {agents.map((a) => (
                <option key={a.id} value={a.id}>{a.name}</option>
              ))}
            </Select>
          </Field>

          <Field label="Contact list (CSV)" hint="Columns: Name, PhoneNumber, Language, CustomContext">
            <div
              onClick={() => fileRef.current?.click()}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => { e.preventDefault(); onCsv(e.dataTransfer.files[0]); }}
              className="cursor-pointer rounded-lg border border-dashed border-line bg-canvas/50 px-4 py-5 text-center transition-colors hover:border-brand-300"
            >
              <Upload className="mx-auto h-4 w-4 text-ink-400" />
              <p className="mt-1.5 text-[12px] font-medium text-ink-700">
                {contacts ? contacts.fileName : 'Click or drop a CSV file'}
              </p>
              <p className="mt-0.5 text-[10.5px] text-muted">
                {contacts ? `${formatNumber(contacts.count)} contacts detected` : 'Header row is skipped automatically'}
              </p>
              <input
                ref={fileRef}
                type="file"
                accept=".csv,text/csv"
                className="hidden"
                onChange={(e) => onCsv(e.target.files?.[0])}
              />
            </div>
            {fileError && <p className="mt-1 text-[11px] text-danger">{fileError}</p>}
          </Field>

          <div className="grid gap-2.5 sm:grid-cols-2">
            <RadioCard
              selected={scheduleType === 'now'}
              onClick={() => setScheduleType('now')}
              title="Start immediately"
              description="Dispatch calls as soon as the campaign is created."
            />
            <RadioCard
              selected={scheduleType === 'scheduled'}
              onClick={() => setScheduleType('scheduled')}
              title="Schedule"
              description="Pick a date and time to begin."
            />
          </div>

          {scheduleType === 'scheduled' && (
            <Field label="Start time">
              <Input type="datetime-local" value={scheduledAt} onChange={(e) => setScheduledAt(e.target.value)} />
            </Field>
          )}

          <Field label="Concurrent calls" hint="How many calls may run at once.">
            <Select value={concurrency} onChange={(e) => setConcurrency(e.target.value)}>
              {['5', '10', '25', '50', '100'].map((n) => (
                <option key={n} value={n}>{n} simultaneous calls</option>
              ))}
            </Select>
          </Field>
        </form>
      </Modal>

      {/* Campaign detail */}
      <Modal open={!!detail} onClose={() => setDetail(null)} title={detail?.name} description="Campaign run details." size="lg">
        {detail && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {[
                ['Status', <CampaignStatusBadge key="s" status={detail.status} />],
                ['Contacts', formatNumber(detail.totalContacts)],
                ['Completed', formatNumber(detail.completedCalls)],
                ['Connected', formatNumber(detail.connectedCalls)],
              ].map(([k, v], i) => (
                <div key={i} className="rounded-md border border-line bg-canvas/50 p-2.5">
                  <p className="text-[9.5px] uppercase tracking-wide text-ink-400">{k}</p>
                  <div className="mt-0.5 text-[12px] font-medium text-ink-800">{v}</div>
                </div>
              ))}
            </div>
            <div className="rounded-lg border border-line p-3.5 text-[11.5px] leading-relaxed text-muted">
              <p className="flex items-center gap-1.5 font-medium text-ink-700"><Users className="h-3.5 w-3.5" /> Contact outcomes</p>
              <p className="mt-1">
                Per-contact results (answered, busy, no answer, failed) appear here once the campaign dispatch service
                reports callbacks. This campaign is currently stored in your workspace only.
              </p>
            </div>
            <div className="flex items-center justify-between border-t border-line pt-3 text-[11px] text-ink-400">
              <span className="flex items-center gap-1.5"><FileText className="h-3 w-3" /> Created {formatDateTime(detail.createdAt)}</span>
              <Badge variant="outline">{detail.language}</Badge>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
