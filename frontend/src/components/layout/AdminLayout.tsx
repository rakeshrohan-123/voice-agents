import React from 'react';
import {
  Activity,
  BarChart3,
  Bot,
  BookOpen,
  Building2,
  CreditCard,
  Gauge,
  LayoutDashboard,
  Plug,
  Receipt,
  ScrollText,
  Settings,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { AppShell, type NavSection } from '../layout/AppShell';

const sections: NavSection[] = [
  {
    label: 'Platform',
    items: [
      { to: '/admin', label: 'Admin Overview', icon: LayoutDashboard, end: true },
      { to: '/admin/users', label: 'User Management', icon: Users },
      { to: '/admin/organizations', label: 'Organizations', icon: Building2 },
      { to: '/admin/agents', label: 'Agent Management', icon: Bot },
      { to: '/admin/knowledge-base', label: 'Knowledge Base', icon: BookOpen },
      { to: '/admin/calls', label: 'Call Monitoring', icon: Activity },
      { to: '/admin/usage', label: 'Usage & Credits', icon: Gauge },
    ],
  },
  {
    label: 'Revenue',
    items: [
      { to: '/admin/subscriptions', label: 'Subscriptions', icon: CreditCard },
      { to: '/admin/payments', label: 'Payments', icon: Receipt },
    ],
  },
  {
    label: 'System',
    items: [
      { to: '/admin/integrations', label: 'API & Integrations', icon: Plug },
      { to: '/admin/logs', label: 'System Logs', icon: ScrollText },
      { to: '/admin/settings', label: 'Platform Settings', icon: Settings },
    ],
  },
];

export const AdminLayout: React.FC = () => <AppShell sections={sections} variant="admin" />;
