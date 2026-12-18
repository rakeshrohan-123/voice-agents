import React, { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  BookOpen,
  Bot,
  Check,
  Cpu,
  FlaskConical,
  Info,
  Languages,
  Mic,
  Phone,
  Plus,
  Rocket,
  Save,
  Server,
  SlidersHorizontal,
  Trash2,
  Volume2,
} from 'lucide-react';
import { useAgents } from '../context/AgentsContext';
import { useKnowledge } from '../context/KnowledgeContext';
import { PageHeader } from '../components/ui/PageHeader';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/Card';
import { Stepper } from '../components/ui/Stepper';
import { Field, Input, RadioCard, Select, Textarea, Toggle } from '../components/ui/Form';
import { AgentStatusBadge } from '../components/ui/StatusBadge';
import { EmptyState } from '../components/ui/EmptyState';
import {
  AGENT_CATEGORIES,
  LANGUAGES,
  LLM_MODELS,
  STT_MODELS,
  TELEPHONY_MODES,
  TTS_MODELS,
  VOICES,
  languageName,
} from '../lib/constants';
import { seedPhoneNumbers } from '../lib/demo-data';
import type {
  Agent,
  AgentCategory,
  AgentInstructionConfig,
  AgentModelConfig,
  AgentStatus,
  AgentTelephonyConfig,
} from '../lib/types';
import { apiErrorMessage, cn } from '../lib/utils';

interface Draft {
  name: string;
  description: string;
  purpose: string;
  category: AgentCategory;
  language: string;
  model: AgentModelConfig;
  instructions: AgentInstructionConfig;
  knowledgeBaseIds: string[];
  telephony: AgentTelephonyConfig;
  sarvamAppId: string;
}

const defaultDraft: Draft = {
  name: '',
  description: '',
  purpose: '',
  category: 'customer-support',
  language: 'hi-IN',
  model: { llm: 'sarvam-105b-conversations', stt: 'saaras:v4', tts: 'bulbul:v3', voice: 'priya', speed: 1.0, temperature: 0.4 },
  instructions: {
    systemPrompt: '',
    personality: '',
    welcomeMessage: '',
    fallbackMessage: '',
    endCallRules: '',
  },
  knowledgeBaseIds: [],
  telephony: { mode: 'sarvam', inbound: true, outbound: true, variables: {}, instructionVariable: '' },
  sarvamAppId: '',
};

const steps = [
  { id: 'basics', title: 'Basics', description: 'Identity and language' },
  { id: 'models', title: 'Models', description: 'Sarvam AI configuration' },
  { id: 'instructions', title: 'Instructions', description: 'Prompt and behaviour' },
  { id: 'knowledge', title: 'Knowledge', description: 'Attach knowledge bases' },
  { id: 'telephony', title: 'Telephony', description: 'Numbers and routing' },
  { id: 'review', title: 'Review', description: 'Confirm and deploy' },
];

const toDraft = (agent: Agent): Draft => ({
  name: agent.name,
  description: agent.description,
  purpose: agent.purpose,
  category: agent.category,
  language: agent.language,
  model: { ...agent.model },
  instructions: { ...agent.instructions },
  knowledgeBaseIds: [...agent.knowledgeBaseIds],
  telephony: { ...agent.telephony },
  sarvamAppId: agent.sarvamAppId ?? '',
});

const FormSection: React.FC<{ title: string; description?: string; children: React.ReactNode; icon?: React.ReactNode }> = ({
  title,
  description,
  children,
  icon,
}) => (
  <section className="space-y-4 border-b border-line pb-6 last:border-0 last:pb-0">
    <div className="flex items-start gap-2.5">
      {icon && <span className="mt-0.5 flex h-6 w-6 items-center justify-center rounded-md bg-brand-50 text-brand-600">{icon}</span>}
      <div>
        <h3 className="text-[13.5px] font-semibold text-ink-900">{title}</h3>
        {description && <p className="mt-0.5 text-[11.5px] leading-relaxed text-muted">{description}</p>}
      </div>
    </div>
    {children}
  </section>
);

const SliderField: React.FC<{
  label: string;
  hint?: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (v: number) => void;
  format?: (v: number) => string;
}> = ({ label, hint, value, min, max, step, onChange, format }) => (
  <div>
    <div className="mb-1.5 flex items-center justify-between">
      <label className="text-[13px] font-medium text-ink-800">{label}</label>
      <span className="num rounded border border-line bg-canvas px-1.5 py-0.5 font-mono text-[11px] text-ink-700">
        {format ? format(value) : value}
      </span>
    </div>
    <input
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(e) => onChange(parseFloat(e.target.value))}
      className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-ink-100 accent-brand-600"
    />
    {hint && <p className="mt-1 text-[11px] text-muted">{hint}</p>}
  </div>
);

const SummaryRow: React.FC<{ label: string; value: React.ReactNode }> = ({ label, value }) => (
  <div className="flex items-baseline justify-between gap-4 border-b border-line py-2 last:border-0">
    <dt className="shrink-0 text-[11.5px] text-muted">{label}</dt>
    <dd className="min-w-0 truncate text-right text-[12px] font-medium text-ink-800">{value}</dd>
  </div>
);

export const AgentBuilderPage: React.FC = () => {
  const { agentId } = useParams<{ agentId: string }>();
  const navigate = useNavigate();
  const { agents, createAgent, updateAgent } = useAgents();
  const { knowledgeBases } = useKnowledge();

  const existing = agentId ? agents.find((a) => a.id === agentId) : undefined;
  const isEdit = !!existing;

  const [step, setStep] = useState(0);
  const [draft, setDraft] = useState<Draft>(() => (existing ? toDraft(existing) : defaultDraft));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const patch = (p: Partial<Draft>) => setDraft((d) => ({ ...d, ...p }));
  const patchModel = (p: Partial<AgentModelConfig>) => setDraft((d) => ({ ...d, model: { ...d.model, ...p } }));
  const patchInstructions = (p: Partial<AgentInstructionConfig>) =>
    setDraft((d) => ({ ...d, instructions: { ...d.instructions, ...p } }));
  const patchTelephony = (p: Partial<AgentTelephonyConfig>) =>
    setDraft((d) => ({ ...d, telephony: { ...d.telephony, ...p } }));

  const attachedKnowledge = useMemo(
    () => knowledgeBases.filter((k) => draft.knowledgeBaseIds.includes(k.id)),
    [knowledgeBases, draft.knowledgeBaseIds],
  );

  const validateStep = (index: number): boolean => {
    const next: Record<string, string> = {};
    if (index === 0) {
      if (draft.name.trim().length < 3) next.name = 'Give the agent a name with at least 3 characters.';
      if (!draft.purpose.trim()) next.purpose = 'Describe what this agent is for.';
    }
    if (index === 2) {
      if (draft.instructions.systemPrompt.trim().length < 20)
        next.systemPrompt = 'Write at least a couple of sentences of system prompt.';
      if (!draft.instructions.welcomeMessage.trim()) next.welcomeMessage = 'Add the first message the agent speaks.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const goNext = () => {
    if (!validateStep(step)) return;
    setStep((s) => Math.min(steps.length - 1, s + 1));
  };

  const persist = async (status: AgentStatus, then: 'list' | 'playground' = 'list') => {
    if (!validateStep(0) || !validateStep(2)) {
      setStep(draft.name.trim().length < 3 || !draft.purpose.trim() ? 0 : 2);
      return;
    }
    setSaving(true);
    setSaveError(null);
    try {
      const targetId = existing
        ? (await updateAgent(existing.id, { ...draft, status }), existing.id)
        : (await createAgent({ ...draft, status })).id;
      navigate(then === 'playground' ? `/playground?agent=${targetId}` : '/agents');
    } catch (err) {
      setSaveError(apiErrorMessage(err, 'Could not save the agent. Check your connection and try again.'));
    } finally {
      setSaving(false);
    }
  };

  const checklist = [
    { label: 'Basics', done: draft.name.trim().length >= 3 && !!draft.purpose.trim() },
    { label: 'Model stack', done: !!draft.model.llm && !!draft.model.voice },
    {
      label: 'Instructions',
      done: draft.instructions.systemPrompt.trim().length >= 20 && !!draft.instructions.welcomeMessage.trim(),
    },
    { label: 'Knowledge', done: draft.knowledgeBaseIds.length > 0, optional: true },
    { label: 'Telephony', done: !!draft.telephony.phoneNumberId || draft.telephony.mode !== 'sarvam', optional: true },
  ];

  if (agentId && !existing) {
    return (
      <EmptyState
        icon={<Bot className="h-5 w-5" />}
        title="Agent not found"
        description="This agent may have been deleted. Return to the agent list to pick another one."
        action={<Link to="/agents"><Button variant="outline">Back to agents</Button></Link>}
      />
    );
  }

  const selectedVoice = VOICES.find((v) => v.id === draft.model.voice);

  return (
    <div className="space-y-5">
      <div>
        <Link to="/agents" className="inline-flex items-center gap-1.5 text-[12px] font-medium text-ink-500 hover:text-ink-800">
          <ArrowLeft className="h-3.5 w-3.5" /> Back to agents
        </Link>
      </div>

      <PageHeader
        title={isEdit ? `Edit ${draft.name || 'agent'}` : 'Create voice agent'}
        description="Configure the agent once, then test it in the playground before publishing it to a phone number."
        actions={
          <>
            {isEdit && existing && <AgentStatusBadge status={existing.status} />}
            <Button variant="outline" onClick={() => navigate('/agents')}>Cancel</Button>
            <Button variant="subtle" loading={saving} leftIcon={<Save className="h-3.5 w-3.5" />} onClick={() => persist('draft')}>
              Save draft
            </Button>
          </>
        }
      />

      <Stepper steps={steps} current={step} onStepClick={(i) => setStep(i)} className="rounded-lg border border-line bg-white px-4 py-3" />

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
        {saveError && (
          <div className="flex items-start gap-2 rounded-lg border border-red-100 bg-red-50 px-3.5 py-2.5 text-[12px] text-red-700 xl:col-span-2">
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            {saveError}
          </div>
        )}
        <Card className="min-w-0">
          <CardHeader>
            <div>
              <CardTitle>
                {step + 1}. {steps[step].title}
              </CardTitle>
              <CardDescription>{steps[step].description}</CardDescription>
            </div>
            <span className="font-mono text-[10px] text-ink-400">{step + 1} / {steps.length}</span>
          </CardHeader>

          <CardContent className="space-y-6">
            {/* ── Step 1: Basics ─────────────────────────────────── */}
            {step === 0 && (
              <>
                <FormSection title="Agent identity" description="A clear name and description help your team find the right agent later.">
                  <Field label="Agent name" htmlFor="agent-name" required error={errors.name}>
                    <Input
                      id="agent-name"
                      placeholder="e.g. EMI Reminder – Hindi"
                      value={draft.name}
                      onChange={(e) => patch({ name: e.target.value })}
                      invalid={!!errors.name}
                    />
                  </Field>
                  <Field label="Description" htmlFor="agent-description" hint="One or two lines shown in the agent list.">
                    <Textarea
                      id="agent-description"
                      rows={2}
                      placeholder="Empathetic EMI reminders with a payment-link hand-off."
                      value={draft.description}
                      onChange={(e) => patch({ description: e.target.value })}
                    />
                  </Field>
                  <Field label="Purpose" htmlFor="agent-purpose" required error={errors.purpose} hint="What should this agent accomplish on a call?">
                    <Textarea
                      id="agent-purpose"
                      rows={2}
                      placeholder="Confirm identity, explain the overdue amount and share a UPI payment link."
                      value={draft.purpose}
                      onChange={(e) => patch({ purpose: e.target.value })}
                      invalid={!!errors.purpose}
                    />
                  </Field>
                </FormSection>

                <FormSection title="Classification" description="Used for filtering, reporting and choosing defaults.">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Agent category" htmlFor="agent-category">
                      <Select id="agent-category" value={draft.category} onChange={(e) => patch({ category: e.target.value as AgentCategory })}>
                        {AGENT_CATEGORIES.map((c) => (
                          <option key={c.id} value={c.id}>{c.name}</option>
                        ))}
                      </Select>
                    </Field>
                    <Field label="Primary language" htmlFor="agent-language">
                      <Select id="agent-language" value={draft.language} onChange={(e) => patch({ language: e.target.value })}>
                        {LANGUAGES.map((l) => (
                          <option key={l.code} value={l.code}>
                            {l.name} ({l.native})
                          </option>
                        ))}
                      </Select>
                    </Field>
                  </div>
                </FormSection>
              </>
            )}

            {/* ── Step 2: Models ────────────────────────────────── */}
            {step === 1 && (
              <>
                <FormSection title="Language model" description="Sarvam's Indic-first LLMs handle reasoning and tool use." icon={<Cpu className="h-3.5 w-3.5" />}>
                  <div className="grid gap-2.5 sm:grid-cols-3">
                    {LLM_MODELS.map((m) => (
                      <RadioCard
                        key={m.id}
                        selected={draft.model.llm === m.id}
                        onClick={() => patchModel({ llm: m.id })}
                        title={m.name}
                        description={m.description}
                      />
                    ))}
                  </div>
                </FormSection>

                <FormSection title="Speech pipeline" description="Sarvam STT turns caller audio into text; Bulbul speaks the reply." icon={<Mic className="h-3.5 w-3.5" />}>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Speech to text" htmlFor="stt-model">
                      <Select id="stt-model" value={draft.model.stt} onChange={(e) => patchModel({ stt: e.target.value })}>
                        {STT_MODELS.map((m) => (
                          <option key={m.id} value={m.id}>{m.name} – {m.description}</option>
                        ))}
                      </Select>
                    </Field>
                    <Field label="Text to speech" htmlFor="tts-model">
                      <Select id="tts-model" value={draft.model.tts} onChange={(e) => patchModel({ tts: e.target.value })}>
                        {TTS_MODELS.map((m) => (
                          <option key={m.id} value={m.id}>{m.name} – {m.description}</option>
                        ))}
                      </Select>
                    </Field>
                  </div>
                </FormSection>

                <FormSection title="Voice & delivery" description="Pick a Bulbul speaker and tune the pace." icon={<Volume2 className="h-3.5 w-3.5" />}>
                  <Field label="Voice" htmlFor="voice" hint={selectedVoice ? `${selectedVoice.style} · ${selectedVoice.gender === 'female' ? 'Female' : 'Male'} speaker` : undefined}>
                    <Select id="voice" value={draft.model.voice} onChange={(e) => patchModel({ voice: e.target.value })}>
                      {VOICES.map((v) => (
                        <option key={v.id} value={v.id}>
                          {v.name} – {v.style}
                        </option>
                      ))}
                    </Select>
                  </Field>
                  <div className="grid gap-5 sm:grid-cols-2">
                    <SliderField
                      label="Speaking speed"
                      value={draft.model.speed}
                      min={0.5}
                      max={1.5}
                      step={0.05}
                      onChange={(v) => patchModel({ speed: v })}
                      format={(v) => `${v.toFixed(2)}×`}
                      hint="Sarvam `pace` parameter."
                    />
                    <SliderField
                      label="Temperature"
                      value={draft.model.temperature}
                      min={0}
                      max={1}
                      step={0.05}
                      onChange={(v) => patchModel({ temperature: v })}
                      format={(v) => v.toFixed(2)}
                      hint="Lower is more consistent; higher is more creative."
                    />
                  </div>
                  <div className="flex items-start gap-2 rounded-md border border-line bg-canvas/60 px-3 py-2 text-[11px] text-muted">
                    <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ink-400" />
                    Only parameters exposed by the Sarvam API are shown here. Language switching is handled
                    automatically by the speech models for the 11 supported languages.
                  </div>
                </FormSection>
              </>
            )}

            {/* ── Step 3: Instructions ──────────────────────────── */}
            {step === 2 && (
              <>
                <FormSection title="System prompt" description="The core instruction the model follows on every turn." icon={<Bot className="h-3.5 w-3.5" />}>
                  <Field label="Prompt" htmlFor="system-prompt" required error={errors.systemPrompt}>
                    <Textarea
                      id="system-prompt"
                      rows={8}
                      className="font-mono text-[12px]"
                      placeholder={'You are a polite banking collections executive for Meridian Finserv.\n\n- Confirm the customer identity before disclosing account details.\n- Explain the overdue amount and offer a payment link.\n- Never threaten; escalate disputes to a human.'}
                      value={draft.instructions.systemPrompt}
                      onChange={(e) => patchInstructions({ systemPrompt: e.target.value })}
                      invalid={!!errors.systemPrompt}
                    />
                    <div className="mt-1 flex justify-between text-[10.5px] text-ink-400">
                      <span>Be explicit about tone, boundaries and escalation.</span>
                      <span className="num font-mono">{draft.instructions.systemPrompt.length} / 4000</span>
                    </div>
                  </Field>
                  <Field label="Agent personality" htmlFor="personality" hint="Short tone descriptor, e.g. “patient, empathetic, concise”.">
                    <Input
                      id="personality"
                      placeholder="Patient, empathetic, never pushy."
                      value={draft.instructions.personality}
                      onChange={(e) => patchInstructions({ personality: e.target.value })}
                    />
                  </Field>
                </FormSection>

                <FormSection title="Conversation flow" description="What the caller hears at the start and when something goes wrong.">
                  <Field label="Welcome message" htmlFor="welcome" required error={errors.welcomeMessage} hint="Spoken immediately when the call connects.">
                    <Textarea
                      id="welcome"
                      rows={2}
                      placeholder="नमस्ते! मैं आपकी बैंक रिकवरी टीम से बात कर रही हूँ…"
                      value={draft.instructions.welcomeMessage}
                      onChange={(e) => patchInstructions({ welcomeMessage: e.target.value })}
                      invalid={!!errors.welcomeMessage}
                    />
                  </Field>
                  <Field label="Fallback response" htmlFor="fallback" hint="Used when the agent cannot understand the caller.">
                    <Textarea
                      id="fallback"
                      rows={2}
                      placeholder="क्षमा करें, मैं समझ नहीं पायी। क्या आप दोबारा बता सकते हैं?"
                      value={draft.instructions.fallbackMessage}
                      onChange={(e) => patchInstructions({ fallbackMessage: e.target.value })}
                    />
                  </Field>
                  <Field label="Conversation termination rules" htmlFor="end-rules" hint="When should the agent end the call on its own?">
                    <Textarea
                      id="end-rules"
                      rows={3}
                      placeholder="End the call when the customer pays, requests a callback, or asks to disconnect. Always thank them before hanging up."
                      value={draft.instructions.endCallRules}
                      onChange={(e) => patchInstructions({ endCallRules: e.target.value })}
                    />
                  </Field>
                </FormSection>
              </>
            )}

            {/* ── Step 4: Knowledge ─────────────────────────────── */}
            {step === 3 && (
              <>
                <div className="flex items-start gap-2 rounded-md border border-brand-100 bg-brand-50/60 px-3.5 py-2.5 text-[11.5px] leading-relaxed text-brand-900/80">
                  <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-600" />
                  Attaching a knowledge base gives the agent a retrieval tool. It decides when to look up your documents
                  based on the knowledge base description.
                </div>

                {knowledgeBases.length === 0 ? (
                  <EmptyState
                    compact
                    icon={<BookOpen className="h-4 w-4" />}
                    title="No knowledge bases yet"
                    description="Create one in the Knowledge Base module, then come back to attach it."
                    action={<Link to="/knowledge"><Button variant="outline" size="sm">Open Knowledge Base</Button></Link>}
                  />
                ) : (
                  <div className="space-y-2">
                    {knowledgeBases.map((kb) => {
                      const selected = draft.knowledgeBaseIds.includes(kb.id);
                      return (
                        <button
                          key={kb.id}
                          type="button"
                          onClick={() =>
                            patch({
                              knowledgeBaseIds: selected
                                ? draft.knowledgeBaseIds.filter((id) => id !== kb.id)
                                : [...draft.knowledgeBaseIds, kb.id],
                            })
                          }
                          className={cn(
                            'flex w-full items-start gap-3 rounded-lg border p-3.5 text-left transition-colors',
                            selected ? 'border-brand-500 bg-brand-50/50 ring-1 ring-brand-500' : 'border-line bg-white hover:border-ink-200',
                          )}
                        >
                          <span
                            className={cn(
                              'mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border',
                              selected ? 'border-brand-600 bg-brand-600 text-white' : 'border-ink-200 bg-white',
                            )}
                          >
                            {selected && <Check className="h-3 w-3" />}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="flex items-center justify-between gap-2">
                              <span className="text-[13px] font-medium text-ink-900">{kb.name}</span>
                              <span className="shrink-0 text-[10px] text-muted">{kb.documents.length} docs</span>
                            </span>
                            <span className="mt-0.5 block text-[11.5px] leading-relaxed text-muted">{kb.description}</span>
                            <span className="mt-1 block text-[10px] text-ink-400">
                              Used by {kb.agentIds.length} agent{kb.agentIds.length === 1 ? '' : 's'}
                            </span>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
                <div className="flex justify-end">
                  <Link to="/knowledge" className="text-[12px] font-medium text-brand-600 hover:text-brand-700">
                    Manage knowledge bases →
                  </Link>
                </div>
              </>
            )}

            {/* ── Step 5: Telephony ─────────────────────────────── */}
            {step === 4 && (
              <>
                <FormSection title="Connection" description="How calls reach this agent. Credentials are stored server-side only." icon={<Phone className="h-3.5 w-3.5" />}>
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    {TELEPHONY_MODES.map((mode) => (
                      <RadioCard
                        key={mode.id}
                        selected={draft.telephony.mode === mode.id}
                        onClick={() => patchTelephony({ mode: mode.id })}
                        title={mode.name}
                        description={mode.description}
                        icon={mode.id === 'sarvam' ? <Phone className="h-4 w-4" /> : <Server className="h-4 w-4" />}
                      />
                    ))}
                  </div>
                </FormSection>

                <FormSection title="Phone number" description="Assign an existing number from the Phone Numbers module.">
                  <Field
                    label="Sarvam App ID"
                    htmlFor="sarvam-app-id"
                    hint="The agent's prompt and voice live in the Sarvam dashboard app. Paste its ID so calls use this agent's configuration."
                  >
                    <Input
                      id="sarvam-app-id"
                      value={draft.sarvamAppId ?? ''}
                      onChange={(e) => patch({ sarvamAppId: e.target.value })}
                      placeholder="Copy agent ID from the Sarvam dashboard"
                      className="font-mono text-xs"
                    />
                  </Field>
                  <Field
                    label="Instruction bridge variable"
                    htmlFor="instruction-variable"
                    hint="Name of an input variable on the Sarvam app. Each call sends this agent's instruction into it. Leave empty to keep the app's own prompt."
                  >
                    <Input
                      id="instruction-variable"
                      value={draft.telephony.instructionVariable ?? ''}
                      onChange={(e) => patchTelephony({ instructionVariable: e.target.value })}
                      placeholder="vayu_instruction"
                      className="font-mono text-xs"
                    />
                  </Field>
                  {draft.telephony.instructionVariable ? (
                    <div className="rounded-md border border-line bg-canvas/60 p-3">
                      <p className="text-[10px] font-semibold uppercase tracking-wide text-ink-400">
                        Sent as {draft.telephony.instructionVariable}
                      </p>
                      <p className="mt-1 line-clamp-5 whitespace-pre-wrap font-mono text-[10.5px] leading-relaxed text-ink-600">
                        {draft.instructions.systemPrompt || 'No system prompt yet.'}
                        {draft.instructions.personality ? `\n\nPersonality: ${draft.instructions.personality}` : ''}
                        {draft.instructions.endCallRules ? `\n\nEnd-of-call rules: ${draft.instructions.endCallRules}` : ''}
                        {'\n\n…'}
                      </p>
                      <p className="mt-1.5 text-[9.5px] leading-relaxed text-ink-400">
                        The backend appends fallback guidance and the language instruction. The variable must exist on
                        the Sarvam app, and the app instruction must reference it with @, or Sarvam will reject the call.
                      </p>
                    </div>
                  ) : (
                    <div className="rounded-md border border-dashed border-line bg-canvas/50 px-3 py-2.5 text-[10.5px] leading-relaxed text-ink-400">
                      No bridge configured – the call follows the Sarvam app's instruction.
                    </div>
                  )}
                  <Field label="Number" htmlFor="phone-number">
                    <Select
                      id="phone-number"
                      value={draft.telephony.phoneNumberId ?? ''}
                      onChange={(e) => patchTelephony({ phoneNumberId: e.target.value || undefined })}
                    >
                      <option value="">No number assigned</option>
                      {seedPhoneNumbers.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.number} · {p.connectionType}
                        </option>
                      ))}
                    </Select>
                  </Field>
                  <div className="space-y-3 rounded-lg border border-line p-3.5">
                    <Toggle
                      checked={draft.telephony.inbound}
                      onChange={(v) => patchTelephony({ inbound: v })}
                      label="Inbound calling"
                      description="Answer calls to the assigned number with this agent."
                    />
                    <Toggle
                      checked={draft.telephony.outbound}
                      onChange={(v) => patchTelephony({ outbound: v })}
                      label="Outbound calling"
                      description="Allow campaigns and test dials to place calls with this agent."
                    />
                  </div>

                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-[13px] font-medium text-ink-800">Agent variables</p>
                        <p className="mt-0.5 text-[11px] leading-relaxed text-muted">
                          Sent with each call. Keys must already be defined as variables on the Sarvam app, otherwise
                          Sarvam rejects the call.
                        </p>
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        leftIcon={<Plus className="h-3 w-3" />}
                        onClick={() => {
                          const vars = draft.telephony.variables ?? {};
                          patchTelephony({ variables: { ...vars, [`variable_${Object.keys(vars).length + 1}`]: '' } });
                        }}
                      >
                        Add
                      </Button>
                    </div>
                    {Object.keys(draft.telephony.variables ?? {}).length === 0 ? (
                      <p className="rounded-md border border-dashed border-line bg-canvas/50 px-3 py-2.5 text-[11px] text-ink-400">
                        No variables mapped. The call will only use the greeting and language overrides.
                      </p>
                    ) : (
                      Object.entries(draft.telephony.variables ?? {}).map(([key, value], idx) => (
                        <div key={idx} className="flex items-center gap-2">
                          <Input
                            value={key}
                            placeholder="variable_name"
                            className="font-mono text-xs"
                            onChange={(e) => {
                              const entries = Object.entries(draft.telephony.variables ?? {});
                              entries[idx] = [e.target.value, value];
                              patchTelephony({ variables: Object.fromEntries(entries) });
                            }}
                          />
                          <Input
                            value={value}
                            placeholder="value"
                            className="font-mono text-xs"
                            onChange={(e) => {
                              const entries = Object.entries(draft.telephony.variables ?? {});
                              entries[idx] = [key, e.target.value];
                              patchTelephony({ variables: Object.fromEntries(entries) });
                            }}
                          />
                          <button
                            type="button"
                            className="rounded-md p-2 text-ink-400 hover:bg-red-50 hover:text-red-600"
                            onClick={() => {
                              const entries = Object.entries(draft.telephony.variables ?? {}).filter((_, i) => i !== idx);
                              patchTelephony({ variables: Object.fromEntries(entries) });
                            }}
                            aria-label="Remove variable"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                  {draft.telephony.mode !== 'sarvam' && (
                    <div className="flex items-start justify-between gap-3 rounded-md border border-line bg-canvas/60 px-3 py-2.5 text-[11.5px] text-muted">
                      <span className="flex items-start gap-2">
                        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ink-400" />
                        SIP / PBX credentials are configured in Integrations and never entered in the browser.
                      </span>
                      <Link to="/integrations" className="shrink-0 font-medium text-brand-600 hover:text-brand-700">
                        Open
                      </Link>
                    </div>
                  )}
                </FormSection>
              </>
            )}

            {/* ── Step 6: Review ────────────────────────────────── */}
            {step === 5 && (
              <div className="space-y-5">
                <div className="rounded-lg border border-line">
                  <div className="flex items-center justify-between border-b border-line bg-canvas/40 px-4 py-2.5">
                    <p className="text-[12.5px] font-semibold text-ink-900">Agent summary</p>
                    <button onClick={() => setStep(0)} className="text-[11px] font-medium text-brand-600 hover:text-brand-700">Edit</button>
                  </div>
                  <dl className="px-4 py-2">
                    <SummaryRow label="Name" value={draft.name || 'Untitled agent'} />
                    <SummaryRow label="Category" value={AGENT_CATEGORIES.find((c) => c.id === draft.category)?.name ?? draft.category} />
                    <SummaryRow label="Language" value={`${languageName(draft.language)} (${draft.language})`} />
                    <SummaryRow label="Description" value={draft.description || '—'} />
                  </dl>
                </div>

                <div className="rounded-lg border border-line">
                  <div className="flex items-center justify-between border-b border-line bg-canvas/40 px-4 py-2.5">
                    <p className="text-[12.5px] font-semibold text-ink-900">Model configuration</p>
                    <button onClick={() => setStep(1)} className="text-[11px] font-medium text-brand-600 hover:text-brand-700">Edit</button>
                  </div>
                  <dl className="px-4 py-2">
                    <SummaryRow label="LLM" value={LLM_MODELS.find((m) => m.id === draft.model.llm)?.name ?? draft.model.llm} />
                    <SummaryRow label="STT" value={draft.model.stt} />
                    <SummaryRow label="TTS" value={`${draft.model.tts} · ${draft.model.voice}`} />
                    <SummaryRow label="Speed / temperature" value={`${draft.model.speed.toFixed(2)}× · ${draft.model.temperature.toFixed(2)}`} />
                  </dl>
                </div>

                <div className="rounded-lg border border-line">
                  <div className="flex items-center justify-between border-b border-line bg-canvas/40 px-4 py-2.5">
                    <p className="text-[12.5px] font-semibold text-ink-900">Instructions</p>
                    <button onClick={() => setStep(2)} className="text-[11px] font-medium text-brand-600 hover:text-brand-700">Edit</button>
                  </div>
                  <dl className="px-4 py-2">
                    <SummaryRow label="Welcome message" value={draft.instructions.welcomeMessage || 'Not set'} />
                    <SummaryRow label="Fallback" value={draft.instructions.fallbackMessage || 'Not set'} />
                    <SummaryRow
                      label="System prompt"
                      value={`${draft.instructions.systemPrompt.slice(0, 80)}${draft.instructions.systemPrompt.length > 80 ? '…' : ''}`}
                    />
                  </dl>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="rounded-lg border border-line p-4">
                    <p className="text-[12.5px] font-semibold text-ink-900">Knowledge bases</p>
                    {attachedKnowledge.length === 0 ? (
                      <p className="mt-1.5 text-[11.5px] text-muted">None attached.</p>
                    ) : (
                      <ul className="mt-2 space-y-1.5">
                        {attachedKnowledge.map((kb) => (
                          <li key={kb.id} className="flex items-center gap-1.5 text-[11.5px] text-ink-600">
                            <BookOpen className="h-3 w-3 text-ink-400" /> {kb.name}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                  <div className="rounded-lg border border-line p-4">
                    <p className="text-[12.5px] font-semibold text-ink-900">Telephony</p>
                    <p className="mt-1.5 text-[11.5px] text-ink-600">
                      {TELEPHONY_MODES.find((m) => m.id === draft.telephony.mode)?.name}
                    </p>
                    <p className="text-[10.5px] text-muted">
                      {draft.telephony.inbound ? 'Inbound' : ''}
                      {draft.telephony.inbound && draft.telephony.outbound ? ' · ' : ''}
                      {draft.telephony.outbound ? 'Outbound' : ''}
                      {!draft.telephony.inbound && !draft.telephony.outbound ? 'No routing enabled' : ''}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 rounded-lg border border-line bg-canvas/50 p-3">
                  <Rocket className="h-4 w-4 text-brand-600" />
                  <p className="flex-1 text-[11.5px] text-muted">
                    Publishing makes the agent available for calls. You can pause it at any time.
                  </p>
                  <Button variant="outline" size="sm" leftIcon={<FlaskConical className="h-3.5 w-3.5" />} onClick={() => persist('draft', 'playground')}>
                    Test agent
                  </Button>
                  <Button variant="subtle" size="sm" onClick={() => persist('draft')}>Save as draft</Button>
                  <Button size="sm" leftIcon={<Rocket className="h-3.5 w-3.5" />} loading={saving} onClick={() => persist('active')}>
                    Publish agent
                  </Button>
                </div>
              </div>
            )}
          </CardContent>

          {/* footer nav */}
          <div className="flex items-center justify-between border-t border-line px-5 py-3">
            <Button variant="outline" size="md" disabled={step === 0} onClick={() => setStep((s) => Math.max(0, s - 1))}>
              Back
            </Button>
            <div className="flex items-center gap-2">
              <span className="hidden text-[11px] text-ink-400 sm:inline">{steps[step].title} · step {step + 1} of {steps.length}</span>
              {step < steps.length - 1 && (
                <Button onClick={goNext} rightIcon={<span aria-hidden>→</span>}>
                  Continue
                </Button>
              )}
            </div>
          </div>
        </Card>

        {/* Right rail */}
        <div className="hidden space-y-4 xl:block">
          <Card>
            <CardHeader>
              <CardTitle>Agent summary</CardTitle>
              <Badge variant="neutral">Draft</Badge>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-md border border-line bg-canvas text-ink-500">
                  <Bot className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-[13px] font-semibold text-ink-900">{draft.name || 'Untitled agent'}</p>
                  <p className="text-[10.5px] text-muted">
                    {languageName(draft.language)} · {selectedVoice?.name ?? draft.model.voice}
                  </p>
                </div>
              </div>
              <dl className="mt-4">
                <SummaryRow label="LLM" value={draft.model.llm} />
                <SummaryRow label="STT / TTS" value={`${draft.model.stt} / ${draft.model.tts}`} />
                <SummaryRow label="Knowledge" value={`${draft.knowledgeBaseIds.length} attached`} />
                <SummaryRow label="Telephony" value={TELEPHONY_MODES.find((m) => m.id === draft.telephony.mode)?.name ?? '—'} />
              </dl>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Readiness</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {checklist.map((item) => (
                <div key={item.label} className="flex items-center justify-between text-[11.5px]">
                  <span className="flex items-center gap-2 text-ink-600">
                    <span
                      className={cn(
                        'flex h-4 w-4 items-center justify-center rounded-full border',
                        item.done ? 'border-emerald-200 bg-emerald-50 text-emerald-600' : 'border-ink-200 bg-white text-ink-300',
                      )}
                    >
                      {item.done ? <Check className="h-2.5 w-2.5" /> : <span className="h-1 w-1 rounded-full bg-ink-300" />}
                    </span>
                    {item.label}
                  </span>
                  <span className={cn('text-[10px]', item.done ? 'text-emerald-600' : 'text-ink-400')}>
                    {item.done ? 'Ready' : item.optional ? 'Optional' : 'Required'}
                  </span>
                </div>
              ))}
            </CardContent>
          </Card>

          <div className="rounded-lg border border-line bg-canvas/60 p-4 text-[11px] leading-relaxed text-muted">
            <p className="flex items-center gap-1.5 font-medium text-ink-700">
              <Languages className="h-3.5 w-3.5 text-brand-600" /> Language coverage
            </p>
            <p className="mt-1.5">
              This agent can converse in {languageName(draft.language)} and switch to the other 10 supported Indian
              languages when the caller does.
            </p>
          </div>

          <div className="rounded-lg border border-line bg-white p-4 text-[11px] leading-relaxed text-muted">
            <p className="flex items-center gap-1.5 font-medium text-ink-700">
              <SlidersHorizontal className="h-3.5 w-3.5 text-brand-600" /> Tip
            </p>
            <p className="mt-1.5">
              Short, specific instructions with clear escalation rules work better than long prompts. Test in the
              playground before publishing.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
