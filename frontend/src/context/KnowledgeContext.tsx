import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import api from '../services/api';
import { apiErrorMessage } from '../lib/utils';
import { useAuth } from './AuthContext';
import type { KnowledgeBase, KnowledgeDocument } from '../lib/types';

export interface KnowledgeQueryResult {
  chunk_id: string;
  document_name: string;
  content: string;
  score: number;
}

interface KnowledgeContextValue {
  knowledgeBases: KnowledgeBase[];
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  getKnowledgeBase: (id: string) => KnowledgeBase | undefined;
  createKnowledgeBase: (name: string, description: string) => Promise<KnowledgeBase>;
  updateKnowledgeBase: (id: string, patch: { name?: string; description?: string }) => Promise<void>;
  deleteKnowledgeBase: (id: string) => Promise<void>;
  uploadDocument: (kbId: string, file: File) => Promise<KnowledgeDocument>;
  removeDocument: (kbId: string, docId: string) => Promise<void>;
  queryKnowledgeBase: (kbId: string, query: string, topK?: number) => Promise<KnowledgeQueryResult[]>;
}

const KnowledgeContext = createContext<KnowledgeContextValue | undefined>(undefined);

export const KnowledgeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { token } = useAuth();
  const [knowledgeBases, setKnowledgeBases] = useState<KnowledgeBase[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!token) {
      setKnowledgeBases([]);
      return;
    }
    setLoading(true);
    try {
      const resp = await api.get<KnowledgeBase[]>('/knowledge');
      setKnowledgeBases(resp.data);
      setError(null);
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not load knowledge bases.'));
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const getKnowledgeBase = useCallback((id: string) => knowledgeBases.find((k) => k.id === id), [knowledgeBases]);

  const createKnowledgeBase = useCallback(async (name: string, description: string) => {
    const resp = await api.post<KnowledgeBase>('/knowledge', { name, description });
    setKnowledgeBases((prev) => [resp.data, ...prev]);
    return resp.data;
  }, []);

  const updateKnowledgeBase = useCallback(async (id: string, patch: { name?: string; description?: string }) => {
    const resp = await api.patch<KnowledgeBase>(`/knowledge/${id}`, patch);
    setKnowledgeBases((prev) => prev.map((k) => (k.id === id ? resp.data : k)));
  }, []);

  const deleteKnowledgeBase = useCallback(async (id: string) => {
    await api.delete(`/knowledge/${id}`);
    setKnowledgeBases((prev) => prev.filter((k) => k.id !== id));
  }, []);

  const uploadDocument = useCallback(async (kbId: string, file: File) => {
    const form = new FormData();
    form.append('file', file);
    const resp = await api.post<KnowledgeDocument>(`/knowledge/${kbId}/documents`, form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    setKnowledgeBases((prev) =>
      prev.map((k) => (k.id === kbId ? { ...k, documents: [resp.data, ...k.documents] } : k)),
    );
    return resp.data;
  }, []);

  const removeDocument = useCallback(async (kbId: string, docId: string) => {
    await api.delete(`/knowledge/${kbId}/documents/${docId}`);
    setKnowledgeBases((prev) =>
      prev.map((k) => (k.id === kbId ? { ...k, documents: k.documents.filter((d) => d.id !== docId) } : k)),
    );
  }, []);

  const queryKnowledgeBase = useCallback(async (kbId: string, query: string, topK = 5) => {
    const resp = await api.post<{ results: KnowledgeQueryResult[] }>(`/knowledge/${kbId}/query`, { query, topK });
    return resp.data.results;
  }, []);

  const value = useMemo(
    () => ({
      knowledgeBases,
      loading,
      error,
      refresh,
      getKnowledgeBase,
      createKnowledgeBase,
      updateKnowledgeBase,
      deleteKnowledgeBase,
      uploadDocument,
      removeDocument,
      queryKnowledgeBase,
    }),
    [knowledgeBases, loading, error, refresh, getKnowledgeBase, createKnowledgeBase, updateKnowledgeBase, deleteKnowledgeBase, uploadDocument, removeDocument, queryKnowledgeBase],
  );

  return <KnowledgeContext.Provider value={value}>{children}</KnowledgeContext.Provider>;
};

export const useKnowledge = (): KnowledgeContextValue => {
  const context = useContext(KnowledgeContext);
  if (!context) throw new Error('useKnowledge must be used within a KnowledgeProvider');
  return context;
};
