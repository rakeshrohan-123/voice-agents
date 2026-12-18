import React, { useMemo, useState } from 'react';
import { Bot, MoreHorizontal, Pause, Play, Search } from 'lucide-react';
import { useAdminData } from '../../context/AdminDataContext';
import { useAgents } from '../../context/AgentsContext';
import { PageHeader } from '../../components/ui/PageHeader';
import { Input, Select } from '../../components/ui/Form';
import { Card } from '../../components/ui/Card';
import { DataTable } from '../../components/ui/Table';
import { AgentStatusBadge } from '../../components/ui/StatusBadge';
import { Dropdown, DropdownItem } from '../../components/ui/Dropdown';
import { StatCard } from '../../components/ui/StatCard';
import { languageName } from '../../lib/constants';
import { formatNumber, relativeTime } from '../../lib/utils';

/** Demo workspace assignment for seeded agents (platform-wide view). */
const agentWorkspace: Record<string, string> = {
  agent_1: 'Meridian Finserv',
  agent_2: 'UrbanKart Commerce',
  agent_3: 'Sattva Realty',
  agent_4: 'Meridian Finserv',
};

export const AdminAgentsPage: React.FC = () => {
  const { agents, setStatus } = useAgents();
  const { users } = useAdminData();
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const filtered = useMemo(
    () =>
      agents.filter((a) => {
        const q = query.toLowerCase();
        return (!q || a.name.toLowerCase().includes(q)) && (statusFilter === 'all' || a.status === statusFilter);
      }),
    [agents, query, statusFilter],
  );

  const totalCalls = agents.reduce((s, a) => s + a.totalCalls, 0);
  const avgSuccess = agents.filter((a) => a.totalCalls > 0).length
    ? Math.round(agents.filter((a) => a.totalCalls > 0).reduce((s, a) => s + a.successRate, 0) / agents.filter((a) => a.totalCalls > 0).length)
    : 0;

  return (
    <div className="space-y-5">
      <PageHeader title="Agent management" description="Every voice agent on the platform, with status and performance controls." />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total agents" value={agents.length} hint="Across workspaces" icon={<Bot className="h-3.5 w-3.5" />} />
        <StatCard label="Active" value={agents.filter((a) => a.status === 'active').length} hint="Serving calls" icon={<Play className="h-3.5 w-3.5" />} />
        <StatCard label="Calls handled" value={formatNumber(totalCalls)} hint="Lifetime" icon={<Bot className="h-3.5 w-3.5" />} />
        <StatCard label="Avg success rate" value={`${avgSuccess}%`} hint="Agents with calls" icon={<Bot className="h-3.5 w-3.5" />} />
      </div>

      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
        <div className="relative flex-1 sm:max-w-xs">
          <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-400" />
          <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search agents…" className="h-9 pl-8 text-xs" />
        </div>
        <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="h-9 w-full text-xs sm:w-36">
          <option value="all">All statuses</option>
          <option value="active">Active</option>
          <option value="draft">Draft</option>
          <option value="paused">Paused</option>
          <option value="failed">Failed</option>
        </Select>
        <p className="text-[11px] text-muted sm:ml-auto">{filtered.length} agents · {users.length} workspaces</p>
      </div>

      <Card>
        <DataTable
          rows={filtered}
          rowKey={(a) => a.id}
          empty={<p className="py-12 text-center text-xs text-muted">No agents match.</p>}
          columns={[
            {
              key: 'agent',
              header: 'Agent',
              render: (a) => (
                <div>
                  <p className="text-[12px] font-medium text-ink-900">{a.name}</p>
                  <p className="text-[10px] text-muted">{agentWorkspace[a.id] ?? 'Platform workspace'}</p>
                </div>
              ),
            },
            { key: 'lang', header: 'Language', render: (a) => <span className="text-[11px] text-muted">{languageName(a.language)}</span> },
            { key: 'model', header: 'Model stack', render: (a) => <span className="font-mono text-[10px] text-ink-500">{a.model.llm} · {a.model.tts}</span> },
            { key: 'status', header: 'Status', render: (a) => <AgentStatusBadge status={a.status} /> },
            { key: 'calls', header: 'Calls', render: (a) => <span className="num text-[11.5px]">{formatNumber(a.totalCalls)}</span> },
            { key: 'success', header: 'Success', render: (a) => <span className="num text-[11.5px]">{a.successRate}%</span> },
            { key: 'updated', header: 'Updated', render: (a) => <span className="text-[10.5px] text-muted">{relativeTime(a.updatedAt)}</span> },
            {
              key: 'actions',
              header: '',
              headerClassName: 'text-right',
              className: 'text-right',
              render: (a) => (
                <Dropdown
                  width="w-44"
                  trigger={<button className="rounded-md p-1.5 text-ink-400 hover:bg-ink-50 hover:text-ink-700" aria-label="Agent actions"><MoreHorizontal className="h-4 w-4" /></button>}
                >
                  {(close) =>
                    a.status === 'active' ? (
                      <DropdownItem icon={<Pause className="h-4 w-4" />} onClick={() => { void setStatus(a.id, 'paused'); close(); }}>Pause agent</DropdownItem>
                    ) : (
                      <DropdownItem icon={<Play className="h-4 w-4" />} onClick={() => { void setStatus(a.id, 'active'); close(); }}>Activate agent</DropdownItem>
                    )
                  }
                </Dropdown>
              ),
            },
          ]}
        />
      </Card>
    </div>
  );
};
