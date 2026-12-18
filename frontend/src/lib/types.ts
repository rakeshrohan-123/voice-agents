/** Domain types shared across the workspace and admin consoles. */

export type AgentStatus = 'draft' | 'active' | 'paused' | 'failed';
export type AgentCategory =
  | 'customer-support'
  | 'collections'
  | 'sales'
  | 'appointments'
  | 'verification'
  | 'other';

export interface AgentModelConfig {
  llm: string;
  stt: string;
  tts: string;
  voice: string;
  speed: number;
  temperature: number;
}

export interface AgentInstructionConfig {
  systemPrompt: string;
  personality: string;
  welcomeMessage: string;
  fallbackMessage: string;
  endCallRules: string;
}

export type TelephonyMode = 'sarvam' | 'sip' | 'asterisk' | 'freeswitch';

export interface AgentTelephonyConfig {
  mode: TelephonyMode;
  phoneNumberId?: string;
  inbound: boolean;
  outbound: boolean;
  /** Key/value pairs that must already exist as variables on the Sarvam app. */
  variables?: Record<string, string>;
  /** Sarvam app variable that receives this agent's composed instruction. */
  instructionVariable?: string;
}

export interface Agent {
  id: string;
  name: string;
  description: string;
  purpose: string;
  category: AgentCategory;
  language: string;
  status: AgentStatus;
  model: AgentModelConfig;
  instructions: AgentInstructionConfig;
  knowledgeBaseIds: string[];
  telephony: AgentTelephonyConfig;
  createdAt: string;
  updatedAt: string;
  totalCalls: number;
  successRate: number;
  avgDuration: number;
  /** Optional Sarvam dashboard app ID that this agent maps to for phone calls. */
  sarvamAppId?: string;
}

export type DocumentStatus = 'queued' | 'processing' | 'indexed' | 'failed';
export type EmbeddingStatus = 'pending' | 'processing' | 'complete' | 'failed';

export interface KnowledgeDocument {
  id: string;
  name: string;
  type: 'pdf' | 'docx' | 'txt' | 'csv' | 'md' | 'url';
  sizeKb: number;
  uploadedAt: string;
  status: DocumentStatus;
  embeddingStatus: EmbeddingStatus;
  chunks: number;
  tokens: number;
}

export interface KnowledgeBase {
  id: string;
  name: string;
  description: string;
  documents: KnowledgeDocument[];
  agentIds: string[];
  updatedAt: string;
}

export type PhoneStatus = 'active' | 'pending' | 'released';

export interface PhoneNumber {
  id: string;
  number: string;
  provider: string;
  connectionType: string;
  region: string;
  assignedAgentId?: string;
  inbound: boolean;
  outbound: boolean;
  status: PhoneStatus;
  createdAt: string;
}

export type CampaignStatus = 'draft' | 'scheduled' | 'running' | 'paused' | 'completed' | 'failed';

export interface Campaign {
  id: string;
  name: string;
  agentId: string;
  language: string;
  status: CampaignStatus;
  totalContacts: number;
  completedCalls: number;
  connectedCalls: number;
  scheduledAt: string;
  createdAt: string;
}

export type PlanId = 'trial' | 'starter' | 'professional' | 'enterprise';

export interface Plan {
  id: PlanId;
  name: string;
  price: number;
  period: string;
  description: string;
  callMinutes: number | 'unlimited';
  agentLimit: number | 'unlimited';
  kbLimit: number | 'unlimited';
  features: string[];
  highlight?: boolean;
}

export interface Invoice {
  id: string;
  date: string;
  amount: number;
  status: 'paid' | 'pending' | 'failed' | 'refunded';
  plan: string;
  method: string;
}

export type AdminUserStatus = 'active' | 'suspended' | 'invited';

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  company: string;
  plan: PlanId;
  agents: number;
  knowledgeBases: number;
  calls: number;
  minutesUsed: number;
  credits: number;
  status: AdminUserStatus;
  joinedAt: string;
  lastActiveAt: string;
  phone: string;
  role: 'owner' | 'admin' | 'member';
}

export interface Organization {
  id: string;
  name: string;
  domain: string;
  plan: PlanId;
  users: number;
  agents: number;
  calls: number;
  minutesUsed: number;
  status: 'active' | 'suspended';
  createdAt: string;
}

export interface AuditLogEntry {
  id: string;
  actor: string;
  action: string;
  target: string;
  ip: string;
  at: string;
  severity: 'info' | 'warning' | 'critical';
}

export interface SubscriptionRecord {
  id: string;
  organization: string;
  plan: PlanId;
  status: 'active' | 'past_due' | 'canceled' | 'trialing';
  seats: number;
  mrr: number;
  renewsAt: string;
  startedAt: string;
}

export interface PaymentRecord {
  id: string;
  organization: string;
  amount: number;
  status: 'captured' | 'pending' | 'failed' | 'refunded';
  method: string;
  gateway: string;
  paidAt: string;
}
