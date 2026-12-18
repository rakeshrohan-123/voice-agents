import React, { useState } from 'react';
import { BookOpen, FileText, Search } from 'lucide-react';
import { useKnowledge } from '../../context/KnowledgeContext';
import { PageHeader } from '../../components/ui/PageHeader';
import { Input } from '../../components/ui/Form';
import { Card } from '../../components/ui/Card';
import { DataTable } from '../../components/ui/Table';
import { Badge } from '../../components/ui/Badge';
import { Modal } from '../../components/ui/Modal';
import { DocumentStatusBadge } from '../../components/ui/StatusBadge';
import { StatCard } from '../../components/ui/StatCard';
import { formatDate, formatNumber } from '../../lib/utils';
import type { KnowledgeBase } from '../../lib/types';

const kbWorkspace: Record<string, string> = {
  kb_1: 'Meridian Finserv',
  kb_2: 'UrbanKart Commerce',
  kb_3: 'Sattva Realty',
};

export const AdminKnowledgeBasePage: React.FC = () => {
  const { knowledgeBases } = useKnowledge();
  const [query, setQuery] = useState('');
  const [inspect, setInspect] = useState<KnowledgeBase | null>(null);

  const filtered = knowledgeBases.filter((k) => !query || k.name.toLowerCase().includes(query.toLowerCase()));
  const totalDocs = knowledgeBases.reduce((s, k) => s + k.documents.length, 0);
  const totalChunks = knowledgeBases.reduce((s, k) => s + k.documents.reduce((x, d) => x + d.chunks, 0), 0);
  const totalTokens = knowledgeBases.reduce((s, k) => s + k.documents.reduce((x, d) => x + d.tokens, 0), 0);
  const processing = knowledgeBases.reduce((s, k) => s + k.documents.filter((d) => d.status !== 'indexed').length, 0);

  return (
    <div className="space-y-5">
      <PageHeader title="Knowledge base monitoring" description="Document ingestion, chunking and embedding status across tenant workspaces." />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Knowledge bases" value={knowledgeBases.length} hint="Across workspaces" icon={<BookOpen className="h-3.5 w-3.5" />} />
        <StatCard label="Documents" value={totalDocs} hint="Uploaded files" icon={<FileText className="h-3.5 w-3.5" />} />
        <StatCard label="Indexed chunks" value={formatNumber(totalChunks)} hint={`${formatNumber(totalTokens)} tokens`} icon={<BookOpen className="h-3.5 w-3.5" />} />
        <StatCard label="Needs attention" value={processing} hint="Queued or processing" icon={<FileText className="h-3.5 w-3.5" />} />
      </div>

      <div className="max-w-xs">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-400" />
          <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search knowledge bases…" className="h-9 pl-8 text-xs" />
        </div>
      </div>

      <Card>
        <DataTable<KnowledgeBase>
          rows={filtered}
          rowKey={(k) => k.id}
          onRowClick={(k) => setInspect(k)}
          empty={<p className="py-12 text-center text-xs text-muted">No knowledge bases match.</p>}
          columns={[
            {
              key: 'name',
              header: 'Knowledge base',
              render: (k) => (
                <div>
                  <p className="text-[12px] font-medium text-ink-900">{k.name}</p>
                  <p className="text-[10px] text-muted">{kbWorkspace[k.id] ?? 'Platform workspace'}</p>
                </div>
              ),
            },
            { key: 'docs', header: 'Documents', render: (k) => <span className="num text-[11.5px]">{k.documents.length}</span> },
            { key: 'chunks', header: 'Chunks', render: (k) => <span className="num text-[11.5px]">{formatNumber(k.documents.reduce((s, d) => s + d.chunks, 0))}</span> },
            { key: 'tokens', header: 'Tokens', render: (k) => <span className="num text-[11.5px]">{formatNumber(k.documents.reduce((s, d) => s + d.tokens, 0))}</span> },
            { key: 'agents', header: 'Linked agents', render: (k) => <span className="num text-[11.5px]">{k.agentIds.length}</span> },
            {
              key: 'health',
              header: 'Status',
              render: (k) => {
                const pending = k.documents.filter((d) => d.status !== 'indexed').length;
                return pending > 0 ? <Badge variant="warning" dot>{pending} processing</Badge> : <Badge variant="success" dot>Healthy</Badge>;
              },
            },
            { key: 'updated', header: 'Updated', render: (k) => <span className="text-[10.5px] text-muted">{formatDate(k.updatedAt)}</span> },
          ]}
        />
      </Card>

      <Modal open={!!inspect} onClose={() => setInspect(null)} title={inspect?.name} description="Documents and ingestion status." size="lg" footer={<Badge variant="outline">{inspect?.documents.length} documents</Badge>}>
        {inspect && (
          <div className="space-y-3">
            <p className="text-[11.5px] leading-relaxed text-muted">{inspect.description}</p>
            <div className="rounded-lg border border-line">
              <DataTable
                rows={inspect.documents}
                rowKey={(d) => d.id}
                dense
                columns={[
                  { key: 'name', header: 'Document', render: (d) => <span className="text-[11px] font-medium text-ink-800">{d.name}</span> },
                  { key: 'type', header: 'Type', render: (d) => <span className="text-[10px] uppercase text-ink-400">{d.type}</span> },
                  { key: 'size', header: 'Size', render: (d) => <span className="text-[10px] text-muted">{d.sizeKb ? `${d.sizeKb} KB` : 'web'}</span> },
                  { key: 'status', header: 'Status', render: (d) => <DocumentStatusBadge status={d.status} /> },
                  { key: 'chunks', header: 'Chunks', render: (d) => <span className="num text-[10.5px]">{d.chunks || '—'}</span> },
                ]}
              />
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
