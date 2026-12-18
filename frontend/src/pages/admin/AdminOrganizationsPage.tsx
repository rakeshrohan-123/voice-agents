import React, { useState } from 'react';
import { Building2, Download, MoreHorizontal, Search, ShieldCheck, ShieldOff } from 'lucide-react';
import { useAdminData } from '../../context/AdminDataContext';
import { PageHeader } from '../../components/ui/PageHeader';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Form';
import { Card } from '../../components/ui/Card';
import { DataTable } from '../../components/ui/Table';
import { Avatar } from '../../components/ui/Avatar';
import { Badge } from '../../components/ui/Badge';
import { Modal } from '../../components/ui/Modal';
import { Dropdown, DropdownItem, DropdownSeparator } from '../../components/ui/Dropdown';
import { PlanBadge } from '../../components/admin/AdminBadges';
import { formatDate, formatNumber } from '../../lib/utils';
import type { Organization } from '../../lib/types';

export const AdminOrganizationsPage: React.FC = () => {
  const { organizations, setOrganizationStatus } = useAdminData();
  const [query, setQuery] = useState('');
  const [inspect, setInspect] = useState<Organization | null>(null);

  const filtered = organizations.filter(
    (o) => !query || o.name.toLowerCase().includes(query.toLowerCase()) || o.domain.toLowerCase().includes(query.toLowerCase()),
  );

  const exportCsv = () => {
    const header = 'id,name,domain,plan,users,agents,calls,minutes,status,created\n';
    const rows = filtered.map((o) => [o.id, o.name, o.domain, o.plan, o.users, o.agents, o.calls, o.minutesUsed, o.status, o.createdAt].join(',')).join('\n');
    const link = document.createElement('a');
    link.href = 'data:text/csv;charset=utf-8,' + encodeURIComponent(header + rows);
    link.download = 'vayu_organizations.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Organizations"
        description="Tenant workspaces, their plans and aggregate voice usage."
        actions={<Button variant="outline" leftIcon={<Download className="h-3.5 w-3.5" />} onClick={exportCsv}>Export CSV</Button>}
      />

      <div className="max-w-xs">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-400" />
          <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search organizations…" className="h-9 pl-8 text-xs" />
        </div>
      </div>

      <Card>
        <DataTable<Organization>
          rows={filtered}
          rowKey={(o) => o.id}
          onRowClick={(o) => setInspect(o)}
          empty={<p className="py-12 text-center text-xs text-muted">No organizations match.</p>}
          columns={[
            {
              key: 'org',
              header: 'Organization',
              render: (o) => (
                <div className="flex items-center gap-2.5">
                  <Avatar name={o.name} size="sm" />
                  <div>
                    <p className="text-[12px] font-medium text-ink-900">{o.name}</p>
                    <p className="text-[10px] text-muted">{o.domain}</p>
                  </div>
                </div>
              ),
            },
            { key: 'plan', header: 'Plan', render: (o) => <PlanBadge plan={o.plan} /> },
            { key: 'users', header: 'Users', render: (o) => <span className="num text-[11.5px]">{o.users}</span> },
            { key: 'agents', header: 'Agents', render: (o) => <span className="num text-[11.5px]">{o.agents}</span> },
            { key: 'calls', header: 'Calls', render: (o) => <span className="num text-[11.5px]">{formatNumber(o.calls)}</span> },
            { key: 'minutes', header: 'Minutes', render: (o) => <span className="num text-[11.5px]">{formatNumber(o.minutesUsed)}</span> },
            { key: 'status', header: 'Status', render: (o) => o.status === 'active' ? <Badge variant="success" dot>Active</Badge> : <Badge variant="danger" dot>Suspended</Badge> },
            { key: 'created', header: 'Created', render: (o) => <span className="whitespace-nowrap text-[10.5px] text-muted">{formatDate(o.createdAt)}</span> },
            {
              key: 'actions',
              header: '',
              headerClassName: 'text-right',
              className: 'text-right',
              render: (o) => (
                <div onClick={(e) => e.stopPropagation()}>
                  <Dropdown
                    width="w-48"
                    trigger={<button className="rounded-md p-1.5 text-ink-400 hover:bg-ink-50 hover:text-ink-700" aria-label="Organization actions"><MoreHorizontal className="h-4 w-4" /></button>}
                  >
                    {(close) => (
                      <>
                        <DropdownItem icon={<Building2 className="h-4 w-4" />} onClick={() => { setInspect(o); close(); }}>Inspect organization</DropdownItem>
                        <DropdownSeparator />
                        {o.status === 'active' ? (
                          <DropdownItem danger icon={<ShieldOff className="h-4 w-4" />} onClick={() => { setOrganizationStatus(o.id, 'suspended'); close(); }}>Suspend organization</DropdownItem>
                        ) : (
                          <DropdownItem icon={<ShieldCheck className="h-4 w-4" />} onClick={() => { setOrganizationStatus(o.id, 'active'); close(); }}>Reactivate organization</DropdownItem>
                        )}
                      </>
                    )}
                  </Dropdown>
                </div>
              ),
            },
          ]}
        />
      </Card>

      <Modal
        open={!!inspect}
        onClose={() => setInspect(null)}
        title={inspect?.name}
        description={inspect?.domain}
        footer={<Button variant="outline" onClick={() => setInspect(null)}>Close</Button>}
      >
        {inspect && (
          <div className="space-y-2 text-[11.5px]">
            {[
              ['Organization ID', <span key="id" className="font-mono">{inspect.id}</span>],
              ['Plan', <PlanBadge key="plan" plan={inspect.plan} />],
              ['Status', inspect.status === 'active' ? <Badge key="s" variant="success" dot>Active</Badge> : <Badge key="s" variant="danger" dot>Suspended</Badge>],
              ['Users', inspect.users],
              ['Agents', inspect.agents],
              ['Calls', formatNumber(inspect.calls)],
              ['Voice minutes', formatNumber(inspect.minutesUsed)],
              ['Created', formatDate(inspect.createdAt)],
            ].map(([k, v], i) => (
              <div key={i} className="flex items-center justify-between border-b border-line py-2 last:border-0">
                <span className="text-muted">{k}</span>
                <span className="font-medium text-ink-800">{v}</span>
              </div>
            ))}
          </div>
        )}
      </Modal>
    </div>
  );
};
