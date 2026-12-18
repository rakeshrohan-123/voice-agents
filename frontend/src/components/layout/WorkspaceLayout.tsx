import React from 'react';
import {
  BarChart3,
  Bot,
  BookOpen,
  CreditCard,
  History,
  LayoutDashboard,
  Megaphone,
  Phone,
  Plug,
  Settings,
  Sparkles,
} from 'lucide-react';
import { AppShell, type NavSection } from '../layout/AppShell';

const sections: NavSection[] = [
  {
    label: 'Workspace',
    items: [
      { to: '/dashboard', label: 'Overview', icon: LayoutDashboard, end: true },
      { to: '/agents', label: 'Agents', icon: Bot },
      { to: '/playground', label: 'Agent Playground', icon: Sparkles },
      { to: '/knowledge', label: 'Knowledge Base', icon: BookOpen },
    ],
  },
  {
    label: 'Voice operations',
    items: [
      { to: '/telephony', label: 'Phone Numbers', icon: Phone },
      { to: '/campaigns', label: 'Campaigns', icon: Megaphone },
      { to: '/call-logs', label: 'Call History', icon: History },
      { to: '/analytics', label: 'Analytics', icon: BarChart3 },
    ],
  },
  {
    label: 'Account',
    items: [
      { to: '/integrations', label: 'Integrations', icon: Plug },
      { to: '/billing', label: 'Billing & Usage', icon: CreditCard },
      { to: '/settings', label: 'Settings', icon: Settings },
    ],
  },
];

export const WorkspaceLayout: React.FC = () => <AppShell sections={sections} variant="workspace" />;
