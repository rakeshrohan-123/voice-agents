import React, { useState } from 'react';
import { Download, Search, ShieldCheck } from 'lucide-react';
import { useAdminData } from '../../context/AdminDataContext';
import { PageHeader } from '../../components/ui/PageHeader';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { DataTable } from '../../components/ui/Table';
import { Tabs } from '../../components/ui/Tabs';
import { Input } from '../../components/ui/Form';
import { Badge } from '../../components/ui/Badge';
import { Modal } from '../../components/ui/Modal';
import { formatDateTime } from '../../lib/utils';
import type { AuditLogEntry } from '../../lib/types';

const severityBadge = (severity: AuditLogEntry['severity']) =>
  severity === 'critical' ? <Badge variant="danger" dot>Critical</Badge> : severity === 'warning' ? <Badge variant="warning" dot>Warning</Badge> : <Badge variant="success" dot>Info</Badge>;

export const AdminLogsPage: React.FC = () => {
  const { logs } = useAdminData();
  const [severity, setSeverity] = useState('all');
  const [query, setQuery] = useState('');
  const [inspect, setInspect] = useState<AuditLogEntry | null>(null);

  const filtered = logs.filter((l) => {
    const matchesSeverity = severity === 'all' || l.severity === severity;
    const q = query.toLowerCase();
    const matchesQuery = !q || l.action.toLowerCase().includes(q) || l.actor.toLowerCase().includes(q) || l.target.toLowerCase().includes(q);
    return matchesSeverity && matchesQuery;
  });

  const exportCsv = () => {
    const header = 'id,at,actor,action,target,ip,severity\n';
    const rows = filtered.map((l) => [l.id, l.at, l.actor, l.action, l.target, l.ip, l.severity].map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    const link = document.createElement('a');
    link.href = 'data:text/csv;charset=utf-8,' + encodeURIComponent(header + rows);
    link.download = 'vayu_audit_logs.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="System logs"
        description="Audit trail for administrative actions, plus system-level events."
        actions={<Button variant="outline" leftIcon={<Download className="h-3.5 w-3.5" />} onClick={exportCsv}>Export logs</Button>}
      />

      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <Tabs
          variant="pill"
          value={severity}
          onChange={setSeverity}
          items={[
            { id: 'all', label: 'All', count: logs.length },
            { id: 'info', label: 'Info', count: logs.filter((l) => l.severity === 'info').length },
            { id: 'warning', label: 'Warning', count: logs.filter((l) => l.severity === 'warning').length },
            { id: 'critical', label: 'Critical', count: logs.filter((l) => l.severity === 'critical').length },
          ]}
        />
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-400" />
          <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search action, actor or target…" className="h-9 w-full pl-8 text-xs sm:w-72" />
        </div>
      </div>

      <Card>
        <DataTable<AuditLogEntry>
          rows={filtered}
          rowKey={(l) => l.id}
          onRowClick={(l) => setInspect(l)}
          empty={<p className="py-12 text-center text-xs text-muted">No log entries match.</p>}
          columns={[
            { key: 'at', header: 'Time', render: (l) => <span className="whitespace-nowrap font-mono text-[10.5px] text-ink-500">{formatDateTime(l.at)}</span> },
            { key: 'actor', header: 'Actor', render: (l) => <span className="text-[11px] text-ink-700">{l.actor}</span> },
            { key: 'action', header: 'Action', render: (l) => <span className="font-mono text-[10.5px] font-medium text-ink-800">{l.action}</span> },
            { key: 'target', header: 'Target', render: (l) => <span className="text-[11px] text-ink-600">{l.target}</span> },
            { key: 'ip', header: 'IP', render: (l) => <span className="font-mono text-[10px] text-ink-400">{l.ip}</span> },
            { key: 'severity', header: 'Severity', render: (l) => severityBadge(l.severity) },
          ]}
        />
      </Card>

      <Modal open={!!inspect} onClose={() => setInspect(null)} title="Log entry" description={inspect?.id} footer={<Button variant="outline" onClick={() => setInspect(null)}>Close</Button>}>
        {inspect && (
          <div className="space-y-1.5 text-[11.5px]">
            {[
              ['Timestamp', formatDateTime(inspect.at)],
              ['Actor', inspect.actor],
              ['Action', <span key="a" className="font-mono">{inspect.action}</span>],
              ['Target', inspect.target],
              ['Source IP', <span key="ip" className="font-mono">{inspect.ip}</span>],
              ['Severity', severityBadge(inspect.severity)],
            ].map(([k, v], i) => (
              <div key={i} className="flex items-center justify-between border-b border-line py-2 last:border-0">
                <span className="text-muted">{k}</span>
                <span className="font-medium text-ink-800">{v}</span>
              </div>
            ))}
            <div className="mt-3 rounded-md border border-line bg-canvas/60 p-3 font-mono text-[10px] leading-relaxed text-ink-500">
              {`{ "id": "${inspect.id}", "event": "${inspect.action}", "target": "${inspect.target}", "severity": "${inspect.severity}", "ip": "${inspect.ip}" }`}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
