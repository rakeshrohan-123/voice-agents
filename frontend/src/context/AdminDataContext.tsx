import React, { createContext, useCallback, useContext, useMemo } from 'react';
import { usePersistentState } from '../hooks/usePersistentState';
import { adminUsers, auditLogs, organizations as seedOrganizations, payments as seedPayments, subscriptions as seedSubscriptions } from '../lib/demo-data';
import type {
  AdminUser,
  AdminUserStatus,
  AuditLogEntry,
  Organization,
  PaymentRecord,
  PlanId,
  SubscriptionRecord,
} from '../lib/types';

interface AdminDataContextValue {
  users: AdminUser[];
  organizations: Organization[];
  subscriptions: SubscriptionRecord[];
  payments: PaymentRecord[];
  logs: AuditLogEntry[];
  setUserStatus: (id: string, status: AdminUserStatus) => void;
  adjustCredits: (id: string, delta: number) => void;
  changeUserPlan: (id: string, plan: PlanId) => void;
  setOrganizationStatus: (id: string, status: Organization['status']) => void;
  setSubscriptionPlan: (id: string, plan: PlanId) => void;
  setSubscriptionStatus: (id: string, status: SubscriptionRecord['status']) => void;
  setPaymentStatus: (id: string, status: PaymentRecord['status']) => void;
  appendLog: (entry: Pick<AuditLogEntry, 'action' | 'target' | 'severity'>) => void;
}

const AdminDataContext = createContext<AdminDataContextValue | undefined>(undefined);

const ACTOR = 'admin@vayuvoice.ai';

export const AdminDataProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [users, setUsers] = usePersistentState<AdminUser[]>('vayu_admin_users_v1', adminUsers);
  const [organizations, setOrganizations] = usePersistentState<Organization[]>('vayu_admin_orgs_v1', seedOrganizations);
  const [subscriptions, setSubscriptions] = usePersistentState<SubscriptionRecord[]>('vayu_admin_subs_v1', seedSubscriptions);
  const [payments, setPayments] = usePersistentState<PaymentRecord[]>('vayu_admin_payments_v1', seedPayments);
  const [logs, setLogs] = usePersistentState<AuditLogEntry[]>('vayu_admin_logs_v1', auditLogs);

  const appendLog = useCallback(
    (entry: Pick<AuditLogEntry, 'action' | 'target' | 'severity'>) => {
      setLogs((prev) => [
        {
          id: 'log_' + Math.random().toString(36).slice(2, 9),
          actor: ACTOR,
          target: entry.target,
          action: entry.action,
          severity: entry.severity,
          ip: '103.21.44.10',
          at: new Date().toISOString(),
        },
        ...prev,
      ]);
    },
    [setLogs],
  );

  const setUserStatus = useCallback(
    (id: string, status: AdminUserStatus) => {
      setUsers((prev) => prev.map((u) => (u.id === id ? { ...u, status } : u)));
      const user = users.find((u) => u.id === id);
      appendLog({ action: `user.${status === 'suspended' ? 'suspended' : 'activated'}`, target: user?.company ?? id, severity: status === 'suspended' ? 'warning' : 'info' });
    },
    [appendLog, setUsers, users],
  );

  const adjustCredits = useCallback(
    (id: string, delta: number) => {
      setUsers((prev) => prev.map((u) => (u.id === id ? { ...u, credits: Math.max(0, u.credits + delta) } : u)));
      const user = users.find((u) => u.id === id);
      appendLog({ action: 'user.credits.adjusted', target: `${user?.company ?? id} · ${delta >= 0 ? '+' : ''}${delta} credits`, severity: 'info' });
    },
    [appendLog, setUsers, users],
  );

  const changeUserPlan = useCallback(
    (id: string, plan: PlanId) => {
      setUsers((prev) => prev.map((u) => (u.id === id ? { ...u, plan } : u)));
      const user = users.find((u) => u.id === id);
      appendLog({ action: 'subscription.plan.changed', target: `${user?.company ?? id} → ${plan}`, severity: 'info' });
    },
    [appendLog, setUsers, users],
  );

  const setOrganizationStatus = useCallback(
    (id: string, status: Organization['status']) => {
      setOrganizations((prev) => prev.map((o) => (o.id === id ? { ...o, status } : o)));
      const org = organizations.find((o) => o.id === id);
      appendLog({ action: `organization.${status === 'suspended' ? 'suspended' : 'activated'}`, target: org?.name ?? id, severity: status === 'suspended' ? 'warning' : 'info' });
    },
    [appendLog, organizations, setOrganizations],
  );

  const setSubscriptionPlan = useCallback(
    (id: string, plan: PlanId) => {
      setSubscriptions((prev) => prev.map((s) => (s.id === id ? { ...s, plan } : s)));
      const sub = subscriptions.find((s) => s.id === id);
      appendLog({ action: 'subscription.plan.changed', target: `${sub?.organization ?? id} → ${plan}`, severity: 'info' });
    },
    [appendLog, setSubscriptions, subscriptions],
  );

  const setSubscriptionStatus = useCallback(
    (id: string, status: SubscriptionRecord['status']) => {
      setSubscriptions((prev) => prev.map((s) => (s.id === id ? { ...s, status } : s)));
      const sub = subscriptions.find((s) => s.id === id);
      appendLog({ action: 'subscription.status.changed', target: `${sub?.organization ?? id} → ${status}`, severity: status === 'canceled' ? 'warning' : 'info' });
    },
    [appendLog, setSubscriptions, subscriptions],
  );

  const setPaymentStatus = useCallback(
    (id: string, status: PaymentRecord['status']) => {
      setPayments((prev) => prev.map((p) => (p.id === id ? { ...p, status } : p)));
      appendLog({ action: `payment.${status}`, target: id, severity: status === 'failed' ? 'warning' : 'info' });
    },
    [appendLog, setPayments],
  );

  const value = useMemo(
    () => ({
      users,
      organizations,
      subscriptions,
      payments,
      logs,
      setUserStatus,
      adjustCredits,
      changeUserPlan,
      setOrganizationStatus,
      setSubscriptionPlan,
      setSubscriptionStatus,
      setPaymentStatus,
      appendLog,
    }),
    [users, organizations, subscriptions, payments, logs, setUserStatus, adjustCredits, changeUserPlan, setOrganizationStatus, setSubscriptionPlan, setSubscriptionStatus, setPaymentStatus, appendLog],
  );

  return <AdminDataContext.Provider value={value}>{children}</AdminDataContext.Provider>;
};

export const useAdminData = (): AdminDataContextValue => {
  const context = useContext(AdminDataContext);
  if (!context) throw new Error('useAdminData must be used within an AdminDataProvider');
  return context;
};
