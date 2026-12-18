import type {
  AdminUser,
  Agent,
  AuditLogEntry,
  Campaign,
  Invoice,
  KnowledgeBase,
  Organization,
  PaymentRecord,
  PhoneNumber,
  Plan,
  SubscriptionRecord,
} from './types';

/**
 * Seed content for the UI-first build.
 * Modules backed by real APIs (call logs, playground, telephony) fetch live data instead;
 * this data keeps the workspace navigable until the remaining backend endpoints exist.
 */

export const seedAgents: Agent[] = [
  {
    id: 'agent_1',
    name: 'Loan Recovery & EMI Collector',
    description: 'Empathetic overdue-payment reminders with UPI payment link hand-off.',
    purpose: 'Collect overdue EMIs politely, confirm identity, and share a payment link.',
    category: 'collections',
    language: 'hi-IN',
    status: 'active',
    model: { llm: 'sarvam-105b-conversations', stt: 'saaras:v4', tts: 'bulbul:v3', voice: 'priya', speed: 1.0, temperature: 0.3 },
    instructions: {
      systemPrompt:
        'You are an empathetic yet firm banking collections executive. Confirm the customer identity before disclosing any account details. Explain the overdue amount clearly, offer a UPI payment link, and never threaten or pressure the customer. Escalate disputes to a human.',
      personality: 'Polite, patient, transparent. Speaks in short sentences.',
      welcomeMessage: 'नमस्ते! मैं आपकी बैंक रिकवरी टीम से बात कर रही हूँ। क्या मेरी बात श्री राजेश जी से हो रही है?',
      fallbackMessage: 'क्षमा करें, मैं यह समझ नहीं पायी। क्या आप दोबारा बता सकते हैं?',
      endCallRules: 'End the call when the customer pays, requests a callback, or asks to disconnect.',
    },
    knowledgeBaseIds: ['kb_1'],
    telephony: { mode: 'sarvam', phoneNumberId: 'pn_1', inbound: true, outbound: true },
    createdAt: '2025-11-02T09:30:00Z',
    updatedAt: '2026-12-14T11:20:00Z',
    totalCalls: 1284,
    successRate: 92,
    avgDuration: 98,
  },
  {
    id: 'agent_2',
    name: 'COD Order Address Verification',
    description: 'Confirms cash-on-delivery addresses before dispatch to reduce RTO.',
    purpose: 'Verify delivery address, landmark, and availability before shipping.',
    category: 'verification',
    language: 'hi-IN',
    status: 'active',
    model: { llm: 'sarvam-105b-conversations', stt: 'saaras:v4', tts: 'bulbul:v3', voice: 'anushka', speed: 1.05, temperature: 0.4 },
    instructions: {
      systemPrompt:
        'You verify cash-on-delivery orders for an e-commerce logistics team. Confirm the customer name, full address with landmark, and a delivery window. If the order should be cancelled, ask for the reason politely and note it.',
      personality: 'Friendly, efficient, Hinglish-friendly.',
      welcomeMessage: 'Hello! Main UrbanKart logistics team se bol rahi hoon. Aapka order address confirm karne ke liye call kiya hai.',
      fallbackMessage: 'Sorry, mujhe samajh nahi aaya. Kya aap address dobara bata sakte hain?',
      endCallRules: 'End once the address is confirmed or the order is cancelled with a reason.',
    },
    knowledgeBaseIds: ['kb_2'],
    telephony: { mode: 'sarvam', phoneNumberId: 'pn_2', inbound: false, outbound: true },
    createdAt: '2025-11-18T14:05:00Z',
    updatedAt: '2026-12-10T08:45:00Z',
    totalCalls: 862,
    successRate: 88,
    avgDuration: 64,
  },
  {
    id: 'agent_3',
    name: 'Tamil Real-Estate Lead Qualifier',
    description: 'Qualifies OMR villa enquiries and books site visits.',
    purpose: 'Qualify buyers for OMR villas and schedule site visits.',
    category: 'sales',
    language: 'ta-IN',
    status: 'paused',
    model: { llm: 'sarvam-105b-conversations', stt: 'saaras:v4', tts: 'bulbul:v3', voice: 'gokul', speed: 1.0, temperature: 0.5 },
    instructions: {
      systemPrompt:
        'You qualify real-estate leads for a Chennai developer. Ask about budget, timeline and family size. If the lead is qualified, offer two site-visit slots. Speak naturally in Tamil and switch to English only if the customer does.',
      personality: 'Warm, curious, never pushy.',
      welcomeMessage: 'வணக்கம்! OMR புதிய வில்லா புராஜெக்ட் பற்றி உங்களுக்கு தகவல் தரலாமா?',
      fallbackMessage: 'மன்னிக்கவும், புரியவில்லை. மீண்டும் சொல்ல முடியுமா?',
      endCallRules: 'End after booking a site visit or when the lead is not interested.',
    },
    knowledgeBaseIds: ['kb_3'],
    telephony: { mode: 'sip', phoneNumberId: 'pn_3', inbound: true, outbound: true },
    createdAt: '2025-12-01T10:15:00Z',
    updatedAt: '2026-11-28T16:30:00Z',
    totalCalls: 418,
    successRate: 76,
    avgDuration: 132,
  },
  {
    id: 'agent_4',
    name: 'Inbound Support Assistant',
    description: 'Answers product questions from the customer support line.',
    purpose: 'Handle inbound product and order questions, escalate when needed.',
    category: 'customer-support',
    language: 'en-IN',
    status: 'draft',
    model: { llm: 'sarvam-105b-conversations', stt: 'saaras:v4', tts: 'bulbul:v3', voice: 'hitesh', speed: 1.0, temperature: 0.35 },
    instructions: {
      systemPrompt:
        'You are the inbound support assistant for Vayu Voice.ai customers. Answer product questions from the knowledge base, keep replies concise, and escalate billing disputes to a human agent.',
      personality: 'Calm, precise, helpful.',
      welcomeMessage: 'Thanks for calling Vayu Voice support. How can I help you today?',
      fallbackMessage: 'Let me connect you with a specialist who can help with that.',
      endCallRules: 'End when the customer confirms the issue is resolved.',
    },
    knowledgeBaseIds: ['kb_2'],
    telephony: { mode: 'freeswitch', inbound: true, outbound: false },
    createdAt: '2026-12-08T07:40:00Z',
    updatedAt: '2026-12-16T09:10:00Z',
    totalCalls: 0,
    successRate: 0,
    avgDuration: 0,
  },
];

export const seedKnowledgeBases: KnowledgeBase[] = [
  {
    id: 'kb_1',
    name: 'Banking Policy Library',
    description: 'EMI policies, overdue fee waivers, grace periods, and payment link procedures for collections agents.',
    agentIds: ['agent_1'],
    updatedAt: '2026-12-12T10:00:00Z',
    documents: [
      { id: 'doc_1', name: 'Credit_Card_EMI_FAQs.pdf', type: 'pdf', sizeKb: 1434, uploadedAt: '2026-11-20T09:12:00Z', status: 'indexed', embeddingStatus: 'complete', chunks: 48, tokens: 24200 },
      { id: 'doc_2', name: 'Overdue_Fee_Waiver_Policy.docx', type: 'docx', sizeKb: 540, uploadedAt: '2026-11-22T15:40:00Z', status: 'indexed', embeddingStatus: 'complete', chunks: 22, tokens: 11000 },
      { id: 'doc_3', name: 'Payment_Link_SOP.txt', type: 'txt', sizeKb: 120, uploadedAt: '2026-12-01T11:05:00Z', status: 'indexed', embeddingStatus: 'complete', chunks: 14, tokens: 7100 },
    ],
  },
  {
    id: 'kb_2',
    name: 'Product Catalog & Returns',
    description: 'Product catalogue, return policy, and order lookup answers for support and verification agents.',
    agentIds: ['agent_2', 'agent_4'],
    updatedAt: '2026-12-14T08:30:00Z',
    documents: [
      { id: 'doc_4', name: 'Product_Catalog_2026.csv', type: 'csv', sizeKb: 890, uploadedAt: '2026-12-02T10:20:00Z', status: 'indexed', embeddingStatus: 'complete', chunks: 64, tokens: 31000 },
      { id: 'doc_5', name: 'Return_Policy_v4.md', type: 'md', sizeKb: 64, uploadedAt: '2026-12-14T08:30:00Z', status: 'processing', embeddingStatus: 'processing', chunks: 0, tokens: 0 },
    ],
  },
  {
    id: 'kb_3',
    name: 'Chennai Villa Brochures',
    description: 'Floor plans, pricing bands, and amenities for OMR villa projects.',
    agentIds: ['agent_3'],
    updatedAt: '2026-11-25T13:00:00Z',
    documents: [
      { id: 'doc_6', name: 'OMR_Villa_Brochure.pdf', type: 'pdf', sizeKb: 2480, uploadedAt: '2026-11-25T13:00:00Z', status: 'indexed', embeddingStatus: 'complete', chunks: 36, tokens: 18500 },
    ],
  },
];

export const seedPhoneNumbers: PhoneNumber[] = [
  {
    id: 'pn_1',
    number: '+91 80 6426 4461',
    provider: 'Sarvam Vobiz',
    connectionType: 'Sarvam Native DID',
    region: 'Bangalore',
    assignedAgentId: 'agent_1',
    inbound: true,
    outbound: true,
    status: 'active',
    createdAt: '2025-10-04T06:00:00Z',
  },
  {
    id: 'pn_2',
    number: '+91 80 4728 1190',
    provider: 'Sarvam Vobiz',
    connectionType: 'Sarvam Native DID',
    region: 'Bangalore',
    assignedAgentId: 'agent_2',
    inbound: true,
    outbound: true,
    status: 'active',
    createdAt: '2025-11-12T06:30:00Z',
  },
  {
    id: 'pn_3',
    number: '+91 22 6902 4410',
    provider: 'Exotel',
    connectionType: 'SIP Trunk (BYOT)',
    region: 'Mumbai',
    assignedAgentId: 'agent_3',
    inbound: true,
    outbound: true,
    status: 'active',
    createdAt: '2025-12-09T09:15:00Z',
  },
];

export const seedCampaigns: Campaign[] = [
  {
    id: 'camp_1',
    name: 'Q4 EMI Overdue Collection Drive',
    agentId: 'agent_1',
    language: 'hi-IN',
    status: 'running',
    totalContacts: 1500,
    completedCalls: 1120,
    connectedCalls: 940,
    scheduledAt: '2026-12-17T04:30:00Z',
    createdAt: '2026-12-15T07:00:00Z',
  },
  {
    id: 'camp_2',
    name: 'Festive Sale COD Verification',
    agentId: 'agent_2',
    language: 'hi-IN',
    status: 'completed',
    totalContacts: 800,
    completedCalls: 800,
    connectedCalls: 761,
    scheduledAt: '2026-12-10T09:00:00Z',
    createdAt: '2026-12-09T11:20:00Z',
  },
  {
    id: 'camp_3',
    name: 'Chennai Villa Pre-launch Outreach',
    agentId: 'agent_3',
    language: 'ta-IN',
    status: 'scheduled',
    totalContacts: 200,
    completedCalls: 0,
    connectedCalls: 0,
    scheduledAt: '2026-12-19T05:30:00Z',
    createdAt: '2026-12-16T15:10:00Z',
  },
  {
    id: 'camp_4',
    name: 'Support Callback – Pending Tickets',
    agentId: 'agent_4',
    language: 'en-IN',
    status: 'draft',
    totalContacts: 0,
    completedCalls: 0,
    connectedCalls: 0,
    scheduledAt: '',
    createdAt: '2026-12-18T05:00:00Z',
  },
];

export const plans: Plan[] = [
  {
    id: 'trial',
    name: 'Free Trial',
    price: 0,
    period: '14 days',
    description: 'Evaluate the platform with a small calling allowance.',
    callMinutes: 60,
    agentLimit: 1,
    kbLimit: 1,
    features: ['60 voice minutes', '1 voice agent', '1 knowledge base', 'Playground testing', 'Community support'],
  },
  {
    id: 'starter',
    name: 'Starter',
    price: 1499,
    period: 'month',
    description: 'For small teams putting their first agents into production.',
    callMinutes: 500,
    agentLimit: 5,
    kbLimit: 3,
    features: ['500 voice minutes', '5 voice agents', '3 knowledge bases', 'Outbound campaigns', 'Email support'],
  },
  {
    id: 'professional',
    name: 'Professional',
    price: 4999,
    period: 'month',
    description: 'For growing operations that need scale and analytics.',
    callMinutes: 2500,
    agentLimit: 20,
    kbLimit: 10,
    features: ['2,500 voice minutes', '20 voice agents', '10 knowledge bases', 'Advanced analytics', 'Priority support'],
    highlight: true,
  },
  {
    id: 'enterprise',
    name: 'Enterprise',
    price: -1,
    period: 'custom',
    description: 'Custom volume, dedicated infrastructure and SLAs.',
    callMinutes: 'unlimited',
    agentLimit: 'unlimited',
    kbLimit: 'unlimited',
    features: ['Custom minute volume', 'Unlimited agents', 'Unlimited knowledge bases', 'Dedicated SIP / PBX', 'SLA & account manager'],
  },
];

export const seedInvoices: Invoice[] = [
  { id: 'inv_2026_12', date: '2026-12-01', amount: 4999, status: 'paid', plan: 'Professional', method: 'UPI · Razorpay' },
  { id: 'inv_2026_11', date: '2026-11-01', amount: 4999, status: 'paid', plan: 'Professional', method: 'UPI · Razorpay' },
  { id: 'inv_2026_10', date: '2026-10-01', amount: 1499, status: 'paid', plan: 'Starter', method: 'Card · Razorpay' },
];

export const adminUsers: AdminUser[] = [
  { id: 'usr_101', name: 'Rohan Sharma', email: 'founder@meridianfinserv.in', company: 'Meridian Finserv', plan: 'professional', agents: 4, knowledgeBases: 3, calls: 2842, minutesUsed: 3120, credits: 840, status: 'active', joinedAt: '2025-11-01T05:00:00Z', lastActiveAt: '2026-12-18T06:12:00Z', phone: '+91 98200 11223', role: 'owner' },
  { id: 'usr_102', name: 'Sneha Patel', email: 'sneha@urbankart.com', company: 'UrbanKart Commerce', plan: 'starter', agents: 5, knowledgeBases: 2, calls: 8642, minutesUsed: 7420, credits: 210, status: 'active', joinedAt: '2025-10-18T09:00:00Z', lastActiveAt: '2026-12-17T16:40:00Z', phone: '+91 99870 44521', role: 'owner' },
  { id: 'usr_103', name: 'Vikramaditya Roy', email: 'v.roy@kavachinsurance.in', company: 'Kavach General Insurance', plan: 'enterprise', agents: 14, knowledgeBases: 9, calls: 33890, minutesUsed: 41240, credits: 5000, status: 'active', joinedAt: '2025-09-12T04:30:00Z', lastActiveAt: '2026-12-18T05:55:00Z', phone: '+91 90040 88991', role: 'admin' },
  { id: 'usr_104', name: 'Karthik Raja', email: 'karthik@sattvarealty.com', company: 'Sattva Realty', plan: 'starter', agents: 2, knowledgeBases: 1, calls: 1265, minutesUsed: 2210, credits: 95, status: 'active', joinedAt: '2025-11-10T10:15:00Z', lastActiveAt: '2026-12-16T12:02:00Z', phone: '+91 94440 12345', role: 'owner' },
  { id: 'usr_105', name: 'Arjun Mehta', email: 'arjun@quickloans.co', company: 'QuickLoans NBFC', plan: 'trial', agents: 1, knowledgeBases: 1, calls: 320, minutesUsed: 380, credits: 0, status: 'active', joinedAt: '2026-11-20T06:45:00Z', lastActiveAt: '2026-12-15T09:30:00Z', phone: '+91 98111 55678', role: 'owner' },
  { id: 'usr_106', name: 'Fatima Sheikh', email: 'fatima@sunrisediagnostics.in', company: 'Sunrise Diagnostics', plan: 'professional', agents: 6, knowledgeBases: 4, calls: 5120, minutesUsed: 6015, credits: 640, status: 'active', joinedAt: '2026-01-08T07:20:00Z', lastActiveAt: '2026-12-18T04:20:00Z', phone: '+91 98450 77890', role: 'admin' },
  { id: 'usr_107', name: 'Devansh Gupta', email: 'dev@northbridgelogistics.com', company: 'Northbridge Logistics', plan: 'starter', agents: 3, knowledgeBases: 1, calls: 980, minutesUsed: 1400, credits: 45, status: 'suspended', joinedAt: '2026-02-14T11:00:00Z', lastActiveAt: '2026-11-30T10:10:00Z', phone: '+91 97000 33445', role: 'member' },
  { id: 'usr_108', name: 'Priya Nair', email: 'priya@vayutechsolutions.in', company: 'Vayu Tech Solutions', plan: 'trial', agents: 0, knowledgeBases: 0, calls: 0, minutesUsed: 0, credits: 60, status: 'invited', joinedAt: '2026-12-16T10:40:00Z', lastActiveAt: '2026-12-16T10:40:00Z', phone: '+91 96320 11220', role: 'member' },
];

export const organizations: Organization[] = [
  { id: 'org_1', name: 'Meridian Finserv', domain: 'meridianfinserv.in', plan: 'professional', users: 4, agents: 4, calls: 2842, minutesUsed: 3120, status: 'active', createdAt: '2025-11-01T05:00:00Z' },
  { id: 'org_2', name: 'UrbanKart Commerce', domain: 'urbankart.com', plan: 'starter', users: 6, agents: 5, calls: 8642, minutesUsed: 7420, status: 'active', createdAt: '2025-10-18T09:00:00Z' },
  { id: 'org_3', name: 'Kavach General Insurance', domain: 'kavachinsurance.in', plan: 'enterprise', users: 22, agents: 14, calls: 33890, minutesUsed: 41240, status: 'active', createdAt: '2025-09-12T04:30:00Z' },
  { id: 'org_4', name: 'Sattva Realty', domain: 'sattvarealty.com', plan: 'starter', users: 2, agents: 2, calls: 1265, minutesUsed: 2210, status: 'active', createdAt: '2025-11-10T10:15:00Z' },
  { id: 'org_5', name: 'QuickLoans NBFC', domain: 'quickloans.co', plan: 'trial', users: 1, agents: 1, calls: 320, minutesUsed: 380, status: 'active', createdAt: '2026-11-20T06:45:00Z' },
  { id: 'org_6', name: 'Sunrise Diagnostics', domain: 'sunrisediagnostics.in', plan: 'professional', users: 8, agents: 6, calls: 5120, minutesUsed: 6015, status: 'active', createdAt: '2026-01-08T07:20:00Z' },
  { id: 'org_7', name: 'Northbridge Logistics', domain: 'northbridgelogistics.com', plan: 'starter', users: 3, agents: 3, calls: 980, minutesUsed: 1400, status: 'suspended', createdAt: '2026-02-14T11:00:00Z' },
];

export const auditLogs: AuditLogEntry[] = [
  { id: 'log_1', actor: 'admin@vayuvoice.ai', action: 'user.credits.adjusted', target: 'QuickLoans NBFC · +100 credits', ip: '103.21.44.10', at: '2026-12-18T05:44:00Z', severity: 'info' },
  { id: 'log_2', actor: 'v.roy@kavachinsurance.in', action: 'agent.published', target: 'Policy Renewal Reminder', ip: '49.36.12.201', at: '2026-12-18T05:12:00Z', severity: 'info' },
  { id: 'log_3', actor: 'admin@vayuvoice.ai', action: 'user.suspended', target: 'Northbridge Logistics', ip: '103.21.44.10', at: '2026-12-17T18:20:00Z', severity: 'warning' },
  { id: 'log_4', actor: 'system', action: 'telephony.webhook.failed', target: 'SIP trunk · Exotel · 3 retries', ip: '10.0.4.12', at: '2026-12-17T16:02:00Z', severity: 'critical' },
  { id: 'log_5', actor: 'founder@meridianfinserv.in', action: 'knowledge.document.uploaded', target: 'Overdue_Fee_Waiver_Policy.docx', ip: '122.176.88.9', at: '2026-12-17T11:30:00Z', severity: 'info' },
  { id: 'log_6', actor: 'admin@vayuvoice.ai', action: 'subscription.plan.changed', target: 'Sunrise Diagnostics → Professional', ip: '103.21.44.10', at: '2026-12-16T09:15:00Z', severity: 'info' },
  { id: 'log_7', actor: 'system', action: 'sarvam.api.rate_limited', target: 'TTS · workspace ws_31', ip: '10.0.4.12', at: '2026-12-15T13:48:00Z', severity: 'warning' },
  { id: 'log_8', actor: 'sneha@urbankart.com', action: 'campaign.started', target: 'Festive Sale COD Verification', ip: '49.207.55.14', at: '2026-12-10T09:00:00Z', severity: 'info' },
];

export const subscriptions: SubscriptionRecord[] = [
  { id: 'sub_1', organization: 'Kavach General Insurance', plan: 'enterprise', status: 'active', seats: 22, mrr: 0, renewsAt: '2027-09-12T00:00:00Z', startedAt: '2025-09-12T00:00:00Z' },
  { id: 'sub_2', organization: 'Meridian Finserv', plan: 'professional', status: 'active', seats: 4, mrr: 4999, renewsAt: '2027-01-01T00:00:00Z', startedAt: '2026-06-01T00:00:00Z' },
  { id: 'sub_3', organization: 'Sunrise Diagnostics', plan: 'professional', status: 'active', seats: 8, mrr: 4999, renewsAt: '2027-01-08T00:00:00Z', startedAt: '2026-01-08T00:00:00Z' },
  { id: 'sub_4', organization: 'UrbanKart Commerce', plan: 'starter', status: 'past_due', seats: 6, mrr: 1499, renewsAt: '2026-12-18T00:00:00Z', startedAt: '2025-10-18T00:00:00Z' },
  { id: 'sub_5', organization: 'Sattva Realty', plan: 'starter', status: 'active', seats: 2, mrr: 1499, renewsAt: '2027-01-10T00:00:00Z', startedAt: '2025-11-10T00:00:00Z' },
  { id: 'sub_6', organization: 'QuickLoans NBFC', plan: 'trial', status: 'trialing', seats: 1, mrr: 0, renewsAt: '2026-12-25T00:00:00Z', startedAt: '2026-11-20T00:00:00Z' },
];

export const payments: PaymentRecord[] = [
  { id: 'pay_9F3K21', organization: 'Meridian Finserv', amount: 4999, status: 'captured', method: 'UPI', gateway: 'Razorpay', paidAt: '2026-12-01T06:12:00Z' },
  { id: 'pay_8A2L09', organization: 'Sunrise Diagnostics', amount: 4999, status: 'captured', method: 'Card', gateway: 'Razorpay', paidAt: '2026-12-08T05:40:00Z' },
  { id: 'pay_7C1M44', organization: 'UrbanKart Commerce', amount: 1499, status: 'failed', method: 'UPI', gateway: 'Razorpay', paidAt: '2026-12-18T04:02:00Z' },
  { id: 'pay_6D4N87', organization: 'Sattva Realty', amount: 1499, status: 'captured', method: 'Netbanking', gateway: 'Razorpay', paidAt: '2026-12-10T09:31:00Z' },
  { id: 'pay_5E5P12', organization: 'QuickLoans NBFC', amount: 0, status: 'pending', method: '—', gateway: 'Razorpay', paidAt: '2026-12-16T11:00:00Z' },
  { id: 'pay_4F6Q90', organization: 'Kavach General Insurance', amount: 249500, status: 'captured', method: 'Bank transfer', gateway: 'Manual', paidAt: '2026-12-02T07:45:00Z' },
];

/** Monthly platform usage for the admin overview (UI seed until aggregate endpoints exist). */
export const adminUsageSeries = [
  { label: 'Jul', value: 18200 },
  { label: 'Aug', value: 21400 },
  { label: 'Sep', value: 19800 },
  { label: 'Oct', value: 26200 },
  { label: 'Nov', value: 30800 },
  { label: 'Dec', value: 35400 },
];
