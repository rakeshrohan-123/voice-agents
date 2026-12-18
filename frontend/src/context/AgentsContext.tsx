import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import api from '../services/api';
import { apiErrorMessage } from '../lib/utils';
import { useAuth } from './AuthContext';
import type { Agent, AgentStatus } from '../lib/types';

export type AgentDraft = Omit<Agent, 'id' | 'createdAt' | 'updatedAt' | 'totalCalls' | 'successRate' | 'avgDuration'>;

interface AgentsContextValue {
  agents: Agent[];
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  getAgent: (id: string) => Agent | undefined;
  createAgent: (agent: AgentDraft) => Promise<Agent>;
  updateAgent: (id: string, patch: Partial<Agent>) => Promise<void>;
  deleteAgent: (id: string) => Promise<void>;
  duplicateAgent: (id: string) => Promise<Agent | undefined>;
  setStatus: (id: string, status: AgentStatus) => Promise<void>;
}

const AgentsContext = createContext<AgentsContextValue | undefined>(undefined);

export const AgentsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { token } = useAuth();
  const [agents, setAgents] = useState<Agent[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!token) {
      setAgents([]);
      return;
    }
    setLoading(true);
    try {
      const resp = await api.get<Agent[]>('/agents');
      setAgents(resp.data);
      setError(null);
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not load agents.'));
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const getAgent = useCallback((id: string) => agents.find((a) => a.id === id), [agents]);

  const createAgent = useCallback(async (draft: AgentDraft) => {
    const resp = await api.post<Agent>('/agents', draft);
    setAgents((prev) => [resp.data, ...prev]);
    return resp.data;
  }, []);

  const updateAgent = useCallback(async (id: string, patch: Partial<Agent>) => {
    const resp = await api.patch<Agent>(`/agents/${id}`, patch);
    setAgents((prev) => prev.map((a) => (a.id === id ? resp.data : a)));
  }, []);

  const deleteAgent = useCallback(async (id: string) => {
    await api.delete(`/agents/${id}`);
    setAgents((prev) => prev.filter((a) => a.id !== id));
  }, []);

  const duplicateAgent = useCallback(
    async (id: string) => {
      const source = agents.find((a) => a.id === id);
      if (!source) return undefined;
      const draft: AgentDraft = {
        name: `${source.name} (Copy)`,
        description: source.description,
        purpose: source.purpose,
        category: source.category,
        language: source.language,
        status: 'draft',
        model: source.model,
        instructions: source.instructions,
        knowledgeBaseIds: source.knowledgeBaseIds,
        telephony: source.telephony,
        sarvamAppId: source.sarvamAppId,
      };
      const created = await createAgent(draft);
      return created;
    },
    [agents, createAgent],
  );

  const setStatus = useCallback(async (id: string, status: AgentStatus) => {
    const resp = await api.patch<Agent>(`/agents/${id}`, { status });
    setAgents((prev) => prev.map((a) => (a.id === id ? resp.data : a)));
  }, []);

  const value = useMemo(
    () => ({ agents, loading, error, refresh, getAgent, createAgent, updateAgent, deleteAgent, duplicateAgent, setStatus }),
    [agents, loading, error, refresh, getAgent, createAgent, updateAgent, deleteAgent, duplicateAgent, setStatus],
  );

  return <AgentsContext.Provider value={value}>{children}</AgentsContext.Provider>;
};

export const useAgents = (): AgentsContextValue => {
  const context = useContext(AgentsContext);
  if (!context) throw new Error('useAgents must be used within an AgentsProvider');
  return context;
};
