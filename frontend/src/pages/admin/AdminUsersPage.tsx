import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Download, MoreHorizontal, Search, ShieldCheck, UserCheck, UserX } from 'lucide-react';
import { useAdminData } from '../../context/AdminDataContext';
import { PageHeader } from '../../components/ui/PageHeader';
import { Button } from '../../components/ui/Button';
import { Input, Select } from '../../components/ui/Form';
import { Card } from '../../components/ui/Card';
import { DataTable } from '../../components/ui/Table';
import { Avatar } from '../../components/ui/Avatar';
import { Dropdown, DropdownItem, DropdownSeparator } from '../../components/ui/Dropdown';
import { PlanBadge, UserStatusBadge } from '../../components/admin/AdminBadges';
import { formatDate, formatNumber } from '../../lib/utils';
import type { AdminUser } from '../../lib/types';

export const AdminUsersPage: React.FC = () => {
  const { users, setUserStatus } = useAdminData();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [plan, setPlan] = useState('all');
  const [status, setStatus] = useState('all');

  const filtered = useMemo(
    () =>
      users.filter((u) => {
        const q = query.toLowerCase();
        const matchesQuery = !q || u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q) || u.company.toLowerCase().includes(q);
        const matchesPlan = plan === 'all' || u.plan === plan;
        const matchesStatus = status === 'all' || u.status === status;
        return matchesQuery && matchesPlan && matchesStatus;
      }),
    [users, query, plan, status],
  );

  const exportCsv = () => {
    const header = 'id,name,email,company,plan,agents,calls,minutes,credits,status,joined\n';
    const rows = filtered
      .map((u) => [u.id, u.name, u.email, u.company, u.plan, u.agents, u.calls, u.minutesUsed, u.credits, u.status, u.joinedAt].map((v) => `"${String(v).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const link = document.createElement('a');
    link.href = 'data:text/csv;charset=utf-8,' + encodeURIComponent(header + rows);
    link.download = 'vayu_users.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="User management"
        description="Every registered account across tenant organizations, with plan, usage and status."
        actions={<Button variant="outline" leftIcon={<Download className="h-3.5 w-3.5" />} onClick={exportCsv}>Export CSV</Button>}
      />

      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
        <div className="relative flex-1 sm:max-w-xs">
          <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-400" />
          <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search name, email or organization…" className="h-9 pl-8 text-xs" />
        </div>
        <Select value={plan} onChange={(e) => setPlan(e.target.value)} className="h-9 w-full text-xs sm:w-36">
          <option value="all">All plans</option>
          <option value="trial">Trial</option>
          <option value="starter">Starter</option>
          <option value="professional">Professional</option>
          <option value="enterprise">Enterprise</option>
        </Select>
        <Select value={status} onChange={(e) => setStatus(e.target.value)} className="h-9 w-full text-xs sm:w-36">
          <option value="all">All statuses</option>
          <option value="active">Active</option>
          <option value="suspended">Suspended</option>
          <option value="invited">Invited</option>
        </Select>
        <p className="text-[11px] text-muted sm:ml-auto">
          {filtered.length} of {users.length} users
        </p>
      </div>

      <Card>
        <DataTable<AdminUser>
          rows={filtered}
          rowKey={(u) => u.id}
          onRowClick={(u) => navigate(`/admin/users/${u.id}`)}
          empty={<p className="py-12 text-center text-xs text-muted">No users match these filters.</p>}
          columns={[
            {
              key: 'user',
              header: 'User',
              render: (u) => (
                <Link to={`/admin/users/${u.id}`} className="flex items-center gap-2.5" onClick={(e) => e.stopPropagation()}>
                  <Avatar name={u.name} size="sm" />
                  <div className="min-w-0">
                    <p className="truncate text-[12px] font-medium text-ink-900">{u.name}</p>
                    <p className="truncate text-[10px] text-muted">{u.email}</p>
                  </div>
                </Link>
              ),
            },
            { key: 'company', header: 'Organization', render: (u) => <span className="text-[11.5px] text-ink-600">{u.company}</span> },
            { key: 'plan', header: 'Plan', render: (u) => <PlanBadge plan={u.plan} /> },
            { key: 'agents', header: 'Agents', render: (u) => <span className="num text-[11.5px]">{u.agents}</span> },
            { key: 'calls', header: 'Calls', render: (u) => <span className="num text-[11.5px]">{formatNumber(u.calls)}</span> },
            { key: 'credits', header: 'Credits', render: (u) => <span className="num text-[11.5px]">{formatNumber(u.credits)}</span> },
            { key: 'status', header: 'Status', render: (u) => <UserStatusBadge status={u.status} /> },
            { key: 'joined', header: 'Joined', render: (u) => <span className="whitespace-nowrap text-[10.5px] text-muted">{formatDate(u.joinedAt)}</span> },
            {
              key: 'actions',
              header: '',
              headerClassName: 'text-right',
              className: 'text-right',
              render: (u) => (
                <div onClick={(e) => e.stopPropagation()}>
                  <Dropdown
                    width="w-48"
                    trigger={
                      <button className="rounded-md p-1.5 text-ink-400 hover:bg-ink-50 hover:text-ink-700" aria-label="User actions">
                        <MoreHorizontal className="h-4 w-4" />
                      </button>
                    }
                  >
                    {(close) => (
                      <>
                        <DropdownItem icon={<ShieldCheck className="h-4 w-4" />} onClick={() => { navigate(`/admin/users/${u.id}`); close(); }}>
                          View profile
                        </DropdownItem>
                        <DropdownSeparator />
                        {u.status === 'suspended' ? (
                          <DropdownItem icon={<UserCheck className="h-4 w-4" />} onClick={() => { setUserStatus(u.id, 'active'); close(); }}>
                            Activate account
                          </DropdownItem>
                        ) : (
                          <DropdownItem danger icon={<UserX className="h-4 w-4" />} onClick={() => { setUserStatus(u.id, 'suspended'); close(); }}>
                            Suspend account
                          </DropdownItem>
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
    </div>
  );
};
