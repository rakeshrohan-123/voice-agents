import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Bot,
  Copy,
  MoreHorizontal,
  Pause,
  Pencil,
  Play,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useAgents } from '../context/AgentsContext';
import { PageHeader } from '../components/ui/PageHeader';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Input, Select } from '../components/ui/Form';
import { Tabs } from '../components/ui/Tabs';
import { AgentStatusBadge } from '../components/ui/StatusBadge';
import { EmptyState } from '../components/ui/EmptyState';
import { Modal } from '../components/ui/Modal';
import { Dropdown, DropdownItem, DropdownSeparator } from '../components/ui/Dropdown';
import { LANGUAGES, languageName } from '../lib/constants';
import { formatDuration, relativeTime } from '../lib/utils';
import type { Agent } from '../lib/types';

export const AgentsPage: React.FC = () => {
  const { agents, deleteAgent, duplicateAgent, setStatus } = useAgents();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [language, setLanguage] = useState('all');
  const [pendingDelete, setPendingDelete] = useState<Agent | null>(null);

  const counts = useMemo(
    () => ({
      all: agents.length,
      active: agents.filter((a) => a.status === 'active').length,
      draft: agents.filter((a) => a.status === 'draft').length,
      paused: agents.filter((a) => a.status === 'paused').length,
      failed: agents.filter((a) => a.status === 'failed').length,
    }),
    [agents],
  );

  const filtered = useMemo(
    () =>
      agents.filter((a) => {
        const matchesQuery =
          !query ||
          a.name.toLowerCase().includes(query.toLowerCase()) ||
          a.description.toLowerCase().includes(query.toLowerCase());
        const matchesStatus = statusFilter === 'all' || a.status === statusFilter;
        const matchesLanguage = language === 'all' || a.language === language;
        return matchesQuery && matchesStatus && matchesLanguage;
      }),
    [agents, query, statusFilter, language],
  );

  return (
    <div className="space-y-5">
      <PageHeader
        title="Voice agents"
        description="Design, configure and deploy conversational agents. Each agent bundles a prompt, a Sarvam model stack, knowledge and telephony."
        actions={
          <Link to="/agents/new">
            <Button leftIcon={<Plus className="h-4 w-4" />}>Create agent</Button>
          </Link>
        }
      />

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <Tabs
          variant="pill"
          value={status}
          onChange={setStatusFilter}
          items={[
            { id: 'all', label: 'All', count: counts.all },
            { id: 'active', label: 'Active', count: counts.active },
            { id: 'draft', label: 'Draft', count: counts.draft },
            { id: 'paused', label: 'Paused', count: counts.paused },
            { id: 'failed', label: 'Failed', count: counts.failed },
          ]}
        />
        <div className="flex flex-col gap-2 sm:flex-row">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-400" />
            <Input
              placeholder="Search agents…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="h-9 w-full pl-8 text-xs sm:w-56"
            />
          </div>
          <Select value={language} onChange={(e) => setLanguage(e.target.value)} className="h-9 w-full text-xs sm:w-40">
            <option value="all">All languages</option>
            {LANGUAGES.map((l) => (
              <option key={l.code} value={l.code}>
                {l.name}
              </option>
            ))}
          </Select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Bot className="h-5 w-5" />}
          title={agents.length === 0 ? 'No agents yet' : 'No agents match these filters'}
          description={
            agents.length === 0
              ? 'Create your first voice agent – pick a language, a voice and a prompt, then test it in the playground.'
              : 'Try a different search term, status or language.'
          }
          action={
            agents.length === 0 ? (
              <Link to="/agents/new">
                <Button leftIcon={<Plus className="h-4 w-4" />}>Create agent</Button>
              </Link>
            ) : (
              <Button
                variant="outline"
                onClick={() => {
                  setQuery('');
                  setStatusFilter('all');
                  setLanguage('all');
                }}
              >
                Clear filters
              </Button>
            )
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((agent) => (
            <div
              key={agent.id}
              className="group flex flex-col rounded-xl border border-line bg-white p-4 transition-colors hover:border-ink-200"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-line bg-canvas text-ink-500">
                    <Bot className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <Link
                      to={`/agents/${agent.id}/edit`}
                      className="block truncate text-[13.5px] font-semibold text-ink-900 hover:text-brand-700"
                    >
                      {agent.name}
                    </Link>
                    <p className="text-[10.5px] text-muted">
                      {languageName(agent.language)} · updated {relativeTime(agent.updatedAt)}
                    </p>
                  </div>
                </div>
                <AgentStatusBadge status={agent.status} />
              </div>

              <p className="mt-3 line-clamp-2 min-h-[32px] text-[12px] leading-relaxed text-muted">
                {agent.description || agent.purpose}
              </p>

              <div className="mt-3 flex flex-wrap gap-1.5">
                <Badge variant="outline">{agent.model.voice}</Badge>
                <Badge variant="outline">{agent.model.llm}</Badge>
                <Badge variant="outline">{agent.knowledgeBaseIds.length} KB</Badge>
              </div>

              <div className="mt-4 grid grid-cols-3 gap-2 border-t border-line pt-3 text-center">
                <div>
                  <p className="num text-[13px] font-semibold text-ink-900">{agent.totalCalls.toLocaleString('en-IN')}</p>
                  <p className="text-[9.5px] text-muted">Calls</p>
                </div>
                <div>
                  <p className="num text-[13px] font-semibold text-ink-900">{agent.successRate}%</p>
                  <p className="text-[9.5px] text-muted">Success</p>
                </div>
                <div>
                  <p className="num text-[13px] font-semibold text-ink-900">{formatDuration(agent.avgDuration)}</p>
                  <p className="text-[9.5px] text-muted">Avg time</p>
                </div>
              </div>

              <div className="mt-3 flex items-center justify-between border-t border-line pt-3">
                <div className="flex items-center gap-1">
                  <Button variant="ghost" size="sm" leftIcon={<Sparkles className="h-3.5 w-3.5" />} onClick={() => navigate(`/playground?agent=${agent.id}`)}>
                    Test
                  </Button>
                  <Button variant="ghost" size="sm" leftIcon={<Pencil className="h-3.5 w-3.5" />} onClick={() => navigate(`/agents/${agent.id}/edit`)}>
                    Edit
                  </Button>
                </div>
                <Dropdown
                  width="w-48"
                  trigger={
                    <button className="rounded-md p-1.5 text-ink-400 hover:bg-ink-50 hover:text-ink-700" aria-label="Agent actions">
                      <MoreHorizontal className="h-4 w-4" />
                    </button>
                  }
                >
                  {(close) => (
                    <>
                      <DropdownItem icon={<Copy className="h-4 w-4" />} onClick={() => { void duplicateAgent(agent.id); close(); }}>
                        Duplicate
                      </DropdownItem>
                      {agent.status === 'active' ? (
                        <DropdownItem icon={<Pause className="h-4 w-4" />} onClick={() => { void setStatus(agent.id, 'paused'); close(); }}>
                          Pause agent
                        </DropdownItem>
                      ) : (
                        <DropdownItem icon={<Play className="h-4 w-4" />} onClick={() => { void setStatus(agent.id, 'active'); close(); }}>
                          Activate agent
                        </DropdownItem>
                      )}
                      <DropdownSeparator />
                      <DropdownItem danger icon={<Trash2 className="h-4 w-4" />} onClick={() => { setPendingDelete(agent); close(); }}>
                        Delete
                      </DropdownItem>
                    </>
                  )}
                </Dropdown>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={!!pendingDelete}
        onClose={() => setPendingDelete(null)}
        title="Delete agent"
        description="This removes the agent configuration from your workspace."
        footer={
          <>
            <Button variant="outline" onClick={() => setPendingDelete(null)}>Cancel</Button>
            <Button
              variant="danger"
              onClick={() => {
                if (pendingDelete) void deleteAgent(pendingDelete.id);
                setPendingDelete(null);
              }}
            >
              Delete agent
            </Button>
          </>
        }
      >
        <p className="text-sm text-ink-600">
          Are you sure you want to delete <strong className="text-ink-900">{pendingDelete?.name}</strong>? Call history
          remains in the analytics records, but the agent configuration cannot be recovered.
        </p>
      </Modal>
    </div>
  );
};
