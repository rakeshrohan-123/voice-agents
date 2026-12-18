import React, { useState } from 'react';
import {
  AlertCircle,
  Bell,
  Building2,
  Check,
  KeyRound,
  Laptop,
  LogOut,
  Mail,
  Plus,
  Save,
  ShieldCheck,
  Smartphone,
  Trash2,
  User,
  Users,
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { usePersistentState } from '../hooks/usePersistentState';
import { PageHeader } from '../components/ui/PageHeader';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Card, CardContent } from '../components/ui/Card';
import { Tabs } from '../components/ui/Tabs';
import { Checkbox, Field, Input, PasswordInput, Select, Toggle } from '../components/ui/Form';
import { Modal } from '../components/ui/Modal';
import { Avatar } from '../components/ui/Avatar';
import { DataTable } from '../components/ui/Table';
import { LANGUAGES } from '../lib/constants';
import { formatDate } from '../lib/utils';

interface TeamMember {
  id: string;
  name: string;
  email: string;
  role: 'Owner' | 'Admin' | 'Member';
  status: 'active' | 'invited';
  joinedAt: string;
}

const seedTeam: TeamMember[] = [
  { id: 'tm_1', name: 'Rohan Sharma', email: 'founder@meridianfinserv.in', role: 'Owner', status: 'active', joinedAt: '2025-11-01T05:00:00Z' },
  { id: 'tm_2', name: 'Ananya Iyer', email: 'ananya@meridianfinserv.in', role: 'Admin', status: 'active', joinedAt: '2026-02-14T09:00:00Z' },
  { id: 'tm_3', name: 'Kabir Menon', email: 'kabir@meridianfinserv.in', role: 'Member', status: 'active', joinedAt: '2026-05-21T11:30:00Z' },
];

const roleBadge = (role: TeamMember['role']) =>
  role === 'Owner' ? <Badge variant="brand">Owner</Badge> : role === 'Admin' ? <Badge variant="info">Admin</Badge> : <Badge variant="neutral">Member</Badge>;

export const SettingsPage: React.FC = () => {
  const { user, updateUser, logout } = useAuth();
  const [tab, setTab] = useState('profile');
  const [saved, setSaved] = useState<string | null>(null);

  const [name, setName] = useState(user?.name ?? '');
  const [email, setEmail] = useState(user?.email ?? '');
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [company, setCompany] = useState(user?.company ?? '');
  const [timezone, setTimezone] = useState('Asia/Kolkata');
  const [defaultLanguage, setDefaultLanguage] = useState('hi-IN');

  const [team, setTeam] = usePersistentState<TeamMember[]>('vayu_team_v1', seedTeam);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<'Admin' | 'Member'>('Member');

  const [notifications, setNotifications] = usePersistentState<Record<string, boolean>>('vayu_notifications_v1', {
    callCompleted: true,
    lowCredits: true,
    weeklySummary: true,
    productUpdates: false,
  });

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordState, setPasswordState] = useState<{ type: 'error' | 'success'; message: string } | null>(null);
  const [changingPassword, setChangingPassword] = useState(false);

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState('');

  const flash = (key: string) => {
    setSaved(key);
    setTimeout(() => setSaved(null), 2000);
  };

  const saveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    updateUser({ name: name.trim() || user?.name, email: email.trim() || user?.email, phone });
    flash('profile');
  };

  const saveOrg = (e: React.FormEvent) => {
    e.preventDefault();
    updateUser({ company: company.trim() || user?.company });
    flash('org');
  };

  const changePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordState(null);
    if (newPassword.length < 8) {
      setPasswordState({ type: 'error', message: 'New password must be at least 8 characters.' });
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordState({ type: 'error', message: 'New passwords do not match.' });
      return;
    }
    setChangingPassword(true);
    try {
      await api.post('/auth/change-password', { old_password: currentPassword, new_password: newPassword });
      setPasswordState({ type: 'success', message: 'Password updated successfully.' });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      const detail = (err as { response?: { data?: { detail?: string } } }).response?.data?.detail;
      setPasswordState({
        type: 'error',
        message: detail || 'Password change is not available on this backend yet. No changes were made.',
      });
    } finally {
      setChangingPassword(false);
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader title="Settings" description="Manage your profile, organization, team and security preferences." />

      <div className="grid gap-5 lg:grid-cols-[200px_minmax(0,1fr)]">
        <nav className="space-y-0.5" aria-label="Settings sections">
          {[
            { id: 'profile', label: 'Profile', icon: User },
            { id: 'organization', label: 'Organization', icon: Building2 },
            { id: 'team', label: 'Team', icon: Users },
            { id: 'notifications', label: 'Notifications', icon: Bell },
            { id: 'security', label: 'Security', icon: ShieldCheck },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                onClick={() => setTab(item.id)}
                className={`flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-left text-[12.5px] font-medium transition-colors ${
                  tab === item.id ? 'bg-brand-50 text-brand-700' : 'text-ink-600 hover:bg-ink-50 hover:text-ink-900'
                }`}
              >
                <Icon className={`h-4 w-4 ${tab === item.id ? 'text-brand-600' : 'text-ink-400'}`} />
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="min-w-0">
          {tab === 'profile' && (
            <Card>
              <CardContent className="space-y-5">
                <div className="flex items-center gap-3 border-b border-line pb-4">
                  <Avatar name={user?.name ?? 'User'} size="lg" />
                  <div>
                    <p className="text-[13px] font-semibold text-ink-900">{user?.name}</p>
                    <p className="text-[11px] text-muted">{user?.email} · {user?.role === 'admin' ? 'Administrator' : 'Workspace user'}</p>
                    <Button variant="ghost" size="sm" className="mt-0.5 h-6 px-0 text-[10.5px] text-brand-600">Change avatar</Button>
                  </div>
                </div>
                <form onSubmit={saveProfile} className="space-y-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Full name" htmlFor="s-name">
                      <Input id="s-name" value={name} onChange={(e) => setName(e.target.value)} />
                    </Field>
                    <Field label="Work email" htmlFor="s-email">
                      <Input id="s-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
                    </Field>
                    <Field label="Phone" htmlFor="s-phone">
                      <Input id="s-phone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+91 98765 43210" />
                    </Field>
                    <Field label="Role">
                      <Input value={user?.role === 'admin' ? 'Administrator' : 'Workspace user'} disabled />
                    </Field>
                  </div>
                  <div className="flex items-center justify-between border-t border-line pt-4">
                    <p className="text-[10.5px] text-ink-400">Member since {formatDate(user?.joinedAt)}</p>
                    <Button type="submit" leftIcon={saved === 'profile' ? <Check className="h-3.5 w-3.5" /> : <Save className="h-3.5 w-3.5" />}>
                      {saved === 'profile' ? 'Saved' : 'Save profile'}
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          )}

          {tab === 'organization' && (
            <Card>
              <CardContent>
                <form onSubmit={saveOrg} className="space-y-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Company name" htmlFor="s-company">
                      <Input id="s-company" value={company} onChange={(e) => setCompany(e.target.value)} />
                    </Field>
                    <Field label="Workspace ID" hint="Used by the backend for tenant isolation.">
                      <Input value={`ws_${user?.id ?? 'workspace'}`} disabled className="font-mono text-xs" />
                    </Field>
                    <Field label="Timezone">
                      <Select value={timezone} onChange={(e) => setTimezone(e.target.value)}>
                        <option value="Asia/Kolkata">Asia/Kolkata (IST)</option>
                        <option value="Asia/Dubai">Asia/Dubai</option>
                        <option value="Europe/London">Europe/London</option>
                        <option value="America/New_York">America/New_York</option>
                      </Select>
                    </Field>
                    <Field label="Default agent language">
                      <Select value={defaultLanguage} onChange={(e) => setDefaultLanguage(e.target.value)}>
                        {LANGUAGES.map((l) => (
                          <option key={l.code} value={l.code}>{l.name} ({l.native})</option>
                        ))}
                      </Select>
                    </Field>
                  </div>
                  <div className="flex justify-end border-t border-line pt-4">
                    <Button type="submit" leftIcon={saved === 'org' ? <Check className="h-3.5 w-3.5" /> : <Save className="h-3.5 w-3.5" />}>
                      {saved === 'org' ? 'Saved' : 'Save organization'}
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          )}

          {tab === 'team' && (
            <Card>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-[13px] font-semibold text-ink-900">Team members</p>
                    <p className="text-[11px] text-muted">People with access to this workspace.</p>
                  </div>
                  <Button size="sm" leftIcon={<Plus className="h-3.5 w-3.5" />} onClick={() => setInviteOpen(true)}>
                    Invite
                  </Button>
                </div>
                <div className="rounded-lg border border-line">
                  <DataTable<TeamMember>
                    rows={team}
                    rowKey={(m) => m.id}
                    dense
                    columns={[
                      {
                        key: 'member',
                        header: 'Member',
                        render: (m) => (
                          <div className="flex items-center gap-2.5">
                            <Avatar name={m.name} size="sm" />
                            <div>
                              <p className="text-[12px] font-medium text-ink-800">{m.name}</p>
                              <p className="text-[10px] text-muted">{m.email}</p>
                            </div>
                          </div>
                        ),
                      },
                      { key: 'role', header: 'Role', render: (m) => roleBadge(m.role) },
                      {
                        key: 'status',
                        header: 'Status',
                        render: (m) => (m.status === 'active' ? <Badge variant="success" dot>Active</Badge> : <Badge variant="warning" dot>Invited</Badge>),
                      },
                      { key: 'joined', header: 'Joined', render: (m) => <span className="text-[10.5px] text-muted">{formatDate(m.joinedAt)}</span> },
                      {
                        key: 'actions',
                        header: '',
                        headerClassName: 'text-right',
                        className: 'text-right',
                        render: (m) =>
                          m.role === 'Owner' ? null : (
                            <button
                              onClick={() => setTeam((prev) => prev.filter((x) => x.id !== m.id))}
                              className="rounded p-1 text-ink-400 hover:bg-red-50 hover:text-red-600"
                              title="Remove member"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          ),
                      },
                    ]}
                  />
                </div>
                <p className="text-[10px] text-ink-400">
                  Invitations are stored locally in this UI build. Email delivery and role enforcement are handled by the backend.
                </p>
              </CardContent>
            </Card>
          )}

          {tab === 'notifications' && (
            <Card>
              <CardContent className="space-y-4">
                <div>
                  <p className="text-[13px] font-semibold text-ink-900">Email notifications</p>
                  <p className="text-[11px] text-muted">Choose what we send to {user?.email}.</p>
                </div>
                <div className="divide-y divide-line rounded-lg border border-line px-4">
                  {[
                    { key: 'callCompleted', label: 'Call completed', desc: 'A summary whenever a call finishes.' },
                    { key: 'lowCredits', label: 'Low credits', desc: 'Alert when voice credits are below 15%.' },
                    { key: 'weeklySummary', label: 'Weekly summary', desc: 'Call volume, success rate and minutes every Monday.' },
                    { key: 'productUpdates', label: 'Product updates', desc: 'New models, features and release notes.' },
                  ].map((n) => (
                    <div key={n.key} className="py-3.5">
                      <Toggle
                        checked={!!notifications[n.key]}
                        onChange={(v) => setNotifications((prev) => ({ ...prev, [n.key]: v }))}
                        label={n.label}
                        description={n.desc}
                      />
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {tab === 'security' && (
            <div className="space-y-4">
              <Card>
                <CardContent>
                  <form onSubmit={changePassword} className="space-y-4">
                    <div className="flex items-center gap-2">
                      <KeyRound className="h-4 w-4 text-brand-600" />
                      <p className="text-[13px] font-semibold text-ink-900">Change password</p>
                    </div>
                    {passwordState && (
                      <div className={`flex items-start gap-2 rounded-lg border px-3 py-2 text-[11.5px] ${passwordState.type === 'success' ? 'border-emerald-100 bg-emerald-50 text-emerald-700' : 'border-red-100 bg-red-50 text-red-700'}`}>
                        <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" /> {passwordState.message}
                      </div>
                    )}
                    <div className="grid gap-4 sm:grid-cols-3">
                      <Field label="Current password"><PasswordInput value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} autoComplete="current-password" /></Field>
                      <Field label="New password"><PasswordInput value={newPassword} onChange={(e) => setNewPassword(e.target.value)} autoComplete="new-password" /></Field>
                      <Field label="Confirm new password"><PasswordInput value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} autoComplete="new-password" /></Field>
                    </div>
                    <div className="flex justify-end border-t border-line pt-4">
                      <Button type="submit" loading={changingPassword} disabled={!currentPassword || !newPassword}>Update password</Button>
                    </div>
                  </form>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="space-y-3">
                  <p className="text-[13px] font-semibold text-ink-900">Active sessions</p>
                  <div className="flex items-center justify-between rounded-lg border border-line px-3.5 py-3">
                    <div className="flex items-center gap-2.5">
                      <Laptop className="h-4 w-4 text-ink-400" />
                      <div>
                        <p className="text-[12px] font-medium text-ink-800">This browser</p>
                        <p className="text-[10px] text-muted">Current session · {user?.email}</p>
                      </div>
                    </div>
                    <Badge variant="success" dot>Current</Badge>
                  </div>
                  <div className="flex items-center justify-between rounded-lg border border-line px-3.5 py-3">
                    <div className="flex items-center gap-2.5">
                      <Smartphone className="h-4 w-4 text-ink-400" />
                      <div>
                        <p className="text-[12px] font-medium text-ink-800">Vayu mobile</p>
                        <p className="text-[10px] text-muted">Last active 3 days ago</p>
                      </div>
                    </div>
                    <Button variant="ghost" size="sm">Revoke</Button>
                  </div>
                  <div className="flex justify-end">
                    <Button variant="outline" size="sm" leftIcon={<LogOut className="h-3.5 w-3.5" />} onClick={logout}>Sign out</Button>
                  </div>
                </CardContent>
              </Card>

              <Card className="border-red-100">
                <CardContent className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                  <div>
                    <p className="text-[13px] font-semibold text-red-700">Danger zone</p>
                    <p className="text-[11px] text-muted">Deleting a workspace removes all agents, knowledge and call data.</p>
                  </div>
                  <Button variant="danger" size="sm" onClick={() => setDeleteOpen(true)} leftIcon={<Trash2 className="h-3.5 w-3.5" />}>
                    Delete workspace
                  </Button>
                </CardContent>
              </Card>
            </div>
          )}
        </div>
      </div>

      {/* Invite */}
      <Modal
        open={inviteOpen}
        onClose={() => setInviteOpen(false)}
        title="Invite team member"
        footer={
          <>
            <Button variant="outline" onClick={() => setInviteOpen(false)}>Cancel</Button>
            <Button
              disabled={!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(inviteEmail)}
              leftIcon={<Mail className="h-3.5 w-3.5" />}
              onClick={() => {
                setTeam((prev) => [
                  ...prev,
                  {
                    id: 'tm_' + Math.random().toString(36).slice(2, 8),
                    name: inviteEmail.split('@')[0],
                    email: inviteEmail,
                    role: inviteRole,
                    status: 'invited',
                    joinedAt: new Date().toISOString(),
                  },
                ]);
                setInviteEmail('');
                setInviteOpen(false);
              }}
            >
              Send invite
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <Field label="Email address" required>
            <Input type="email" value={inviteEmail} onChange={(e) => setInviteEmail(e.target.value)} placeholder="teammate@company.com" />
          </Field>
          <Field label="Role">
            <Select value={inviteRole} onChange={(e) => setInviteRole(e.target.value as 'Admin' | 'Member')}>
              <option value="Member">Member – build and test agents</option>
              <option value="Admin">Admin – manage team and billing</option>
            </Select>
          </Field>
        </div>
      </Modal>

      {/* Delete workspace */}
      <Modal
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        title="Delete workspace"
        footer={
          <>
            <Button variant="outline" onClick={() => setDeleteOpen(false)}>Cancel</Button>
            <Button variant="danger" disabled={deleteConfirm !== (user?.company ?? '')} onClick={() => setDeleteOpen(false)}>
              Delete workspace
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <div className="flex items-start gap-2 rounded-lg border border-red-100 bg-red-50 p-3 text-[11.5px] leading-relaxed text-red-700">
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            This action is permanent. All agents, knowledge bases and call records in this workspace will be removed.
          </div>
          <Field label={`Type “${user?.company}” to confirm`}>
            <Input value={deleteConfirm} onChange={(e) => setDeleteConfirm(e.target.value)} placeholder={user?.company} />
          </Field>
          <p className="text-[10.5px] text-ink-400">
            Workspace deletion is completed by a platform administrator after identity verification.
          </p>
        </div>
      </Modal>
    </div>
  );
};
