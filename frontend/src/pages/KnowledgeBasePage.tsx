import React, { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  Check,
  Database,
  FileText,
  Globe,
  Link2,
  Loader2,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import api from '../services/api';
import { useKnowledge } from '../context/KnowledgeContext';
import { useAgents } from '../context/AgentsContext';
import { PageHeader } from '../components/ui/PageHeader';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/Card';
import { Field, Input, Textarea, Toggle } from '../components/ui/Form';
import { Tabs } from '../components/ui/Tabs';
import { Modal } from '../components/ui/Modal';
import { EmptyState } from '../components/ui/EmptyState';
import { DocumentStatusBadge } from '../components/ui/StatusBadge';
import { DataTable } from '../components/ui/Table';
import { apiErrorMessage, formatDate, formatNumber } from '../lib/utils';
import type { KnowledgeDocument } from '../lib/types';

const ACCEPTED = '.pdf,.docx,.txt,.csv,.md';

export const KnowledgeBasePage: React.FC = () => {
  const {
    knowledgeBases,
    loading,
    error,
    refresh,
    createKnowledgeBase,
    updateKnowledgeBase,
    deleteKnowledgeBase,
    uploadDocument,
    removeDocument,
    queryKnowledgeBase,
  } = useKnowledge();
  const { agents, updateAgent } = useAgents();

  const [selectedId, setSelectedId] = useState('');
  const selected = knowledgeBases.find((k) => k.id === selectedId) ?? knowledgeBases[0];

  const [tab, setTab] = useState('documents');
  const [docQuery, setDocQuery] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [previewDoc, setPreviewDoc] = useState<KnowledgeDocument | null>(null);
  const [deleteKbOpen, setDeleteKbOpen] = useState(false);
  const [urlInput, setUrlInput] = useState('');
  const [uploading, setUploading] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionNotice, setActionNotice] = useState<string | null>(null);

  const [retrievalQuery, setRetrievalQuery] = useState('');
  const [ranQuery, setRanQuery] = useState<string | null>(null);
  const [retrievalLoading, setRetrievalLoading] = useState(false);
  const [retrievalResults, setRetrievalResults] = useState<
    { chunk_id: string; document_name: string; content: string; score: number }[]
  >([]);

  const [editName, setEditName] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (selected) {
      setEditName(selected.name);
      setEditDescription(selected.description);
      setRanQuery(null);
      setRetrievalResults([]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected?.id]);

  const docs = selected?.documents ?? [];
  const filteredDocs = docs.filter((d) => d.name.toLowerCase().includes(docQuery.toLowerCase()));

  const notify = (message: string) => {
    setActionNotice(message);
    setTimeout(() => setActionNotice(null), 3000);
  };

  const onUpload = async (files: FileList | null) => {
    if (!selected || !files || files.length === 0) return;
    setUploading(true);
    setActionError(null);
    try {
      for (const file of Array.from(files)) {
        await uploadDocument(selected.id, file);
      }
      notify(`${files.length} document${files.length > 1 ? 's' : ''} uploaded and indexed.`);
    } catch (err) {
      setActionError(apiErrorMessage(err, 'Upload failed.'));
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const onIngestUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected || !urlInput.trim()) return;
    setUploading(true);
    setActionError(null);
    try {
      await api.post(`/knowledge/${selected.id}/documents/url`, { url: urlInput.trim() });
      await refresh();
      setUrlInput('');
      notify('Web page ingested.');
    } catch (err) {
      setActionError(apiErrorMessage(err, 'Could not ingest that URL.'));
    } finally {
      setUploading(false);
    }
  };

  const runRetrieval = async () => {
    if (!selected || !retrievalQuery.trim()) return;
    setRetrievalLoading(true);
    setActionError(null);
    try {
      const results = await queryKnowledgeBase(selected.id, retrievalQuery.trim(), 5);
      setRetrievalResults(results);
      setRanQuery(retrievalQuery.trim());
    } catch (err) {
      setActionError(apiErrorMessage(err, 'Retrieval test failed.'));
    } finally {
      setRetrievalLoading(false);
    }
  };

  const toggleAgent = async (agentId: string) => {
    const agent = agents.find((a) => a.id === agentId);
    if (!agent || !selected) return;
    const linked = selected.agentIds.includes(agentId);
    const nextIds = linked
      ? agent.knowledgeBaseIds.filter((id) => id !== selected.id)
      : [...agent.knowledgeBaseIds, selected.id];
    try {
      await updateAgent(agentId, { knowledgeBaseIds: nextIds });
      await refresh();
    } catch (err) {
      setActionError(apiErrorMessage(err, 'Could not update the agent link.'));
    }
  };

  const createModal = (
    <Modal
      open={createOpen}
      onClose={() => setCreateOpen(false)}
      title="Create knowledge base"
      description="Group documents that belong to the same business context."
      footer={
        <>
          <Button variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
          <Button
            disabled={!newName.trim()}
            onClick={() => {
              void createKnowledgeBase(newName.trim(), newDescription.trim())
                .then((kb) => {
                  setSelectedId(kb.id);
                  setNewName('');
                  setNewDescription('');
                  setCreateOpen(false);
                  setTab('documents');
                })
                .catch((err) => setActionError(apiErrorMessage(err, 'Could not create the knowledge base.')));
            }}
          >
            Create knowledge base
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <Field label="Name" required>
          <Input placeholder="e.g. Insurance Policy Library" value={newName} onChange={(e) => setNewName(e.target.value)} autoFocus />
        </Field>
        <Field label="Description" hint="Tell the agent what this knowledge base contains and when to use it.">
          <Textarea rows={3} placeholder="Policies, claim rules and premium tables for the renewal agent." value={newDescription} onChange={(e) => setNewDescription(e.target.value)} />
        </Field>
      </div>
    </Modal>
  );

  if (loading && knowledgeBases.length === 0) {
    return (
      <div className="flex items-center justify-center py-24">
        <Loader2 className="h-5 w-5 animate-spin text-brand-500" />
      </div>
    );
  }

  if (error && knowledgeBases.length === 0) {
    return (
      <EmptyState
        icon={<BookOpen className="h-5 w-5" />}
        title="Could not load knowledge bases"
        description={error}
        action={<Button variant="outline" onClick={() => void refresh()}>Retry</Button>}
      />
    );
  }

  if (!selected) {
    return (
      <div className="space-y-5">
        <PageHeader
          title="Knowledge base"
          description="Upload policies, catalogues and brochures so agents answer from your documents instead of guessing."
          actions={<Button onClick={() => setCreateOpen(true)} leftIcon={<Plus className="h-4 w-4" />}>Create knowledge base</Button>}
        />
        <EmptyState
          icon={<BookOpen className="h-5 w-5" />}
          title="No knowledge bases yet"
          description="Create a knowledge base to give your agents grounded answers from your own documents."
          action={<Button onClick={() => setCreateOpen(true)} leftIcon={<Plus className="h-4 w-4" />}>Create knowledge base</Button>}
        />
        {createModal}
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Knowledge base"
        description="Upload policies, catalogues and brochures so agents answer from your documents instead of guessing."
        actions={<Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => setCreateOpen(true)}>Create knowledge base</Button>}
      />

      {(actionError || actionNotice) && (
        <div className={`flex items-center justify-between rounded-lg border px-3.5 py-2 text-[12px] ${actionError ? 'border-red-100 bg-red-50 text-red-700' : 'border-emerald-100 bg-emerald-50 text-emerald-700'}`}>
          <span className="flex items-center gap-1.5">
            {actionError ? <span className="font-medium">Error:</span> : <Check className="h-3.5 w-3.5" />}
            {actionError || actionNotice}
          </span>
          {actionError && <button onClick={() => setActionError(null)} className="text-[11px] underline">dismiss</button>}
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-[260px_minmax(0,1fr)]">
        {/* KB list */}
        <div className="space-y-2">
          {knowledgeBases.map((kb) => (
            <button
              key={kb.id}
              onClick={() => setSelectedId(kb.id)}
              className={`w-full rounded-lg border p-3 text-left transition-colors ${
                kb.id === selected.id ? 'border-brand-300 bg-brand-50/60' : 'border-line bg-white hover:border-ink-200'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className={`truncate text-[12.5px] font-medium ${kb.id === selected.id ? 'text-brand-800' : 'text-ink-800'}`}>{kb.name}</span>
                <span className="shrink-0 text-[10px] text-ink-400">{kb.documents.length}</span>
              </div>
              <p className="mt-0.5 line-clamp-2 text-[10.5px] leading-snug text-muted">{kb.description}</p>
              <div className="mt-1.5 flex items-center gap-1.5">
                <Badge variant="outline" className="px-1.5 py-0 text-[9px]">
                  {kb.agentIds.length} agent{kb.agentIds.length === 1 ? '' : 's'}
                </Badge>
                <span className="text-[9px] text-ink-400">{formatDate(kb.updatedAt)}</span>
              </div>
            </button>
          ))}
        </div>

        {/* Detail */}
        <div className="min-w-0 space-y-4">
          <Card>
            <CardHeader className="items-start">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <CardTitle className="text-base">{selected.name}</CardTitle>
                  <Badge variant={selected.documents.some((d) => d.status === 'indexed') ? 'success' : 'neutral'} dot>
                    {selected.documents.filter((d) => d.status === 'indexed').length} indexed
                  </Badge>
                </div>
                <CardDescription className="max-w-2xl">{selected.description}</CardDescription>
              </div>
              <div className="flex shrink-0 items-center gap-2 text-[10.5px] text-muted">
                <Database className="h-3.5 w-3.5" />
                {formatNumber(selected.documents.reduce((s, d) => s + d.chunks, 0))} chunks
              </div>
            </CardHeader>
            <div className="px-5 pt-3">
              <Tabs
                value={tab}
                onChange={setTab}
                items={[
                  { id: 'documents', label: 'Documents', count: selected.documents.length },
                  { id: 'retrieval', label: 'Retrieval' },
                  { id: 'agents', label: 'Agents', count: selected.agentIds.length },
                  { id: 'settings', label: 'Settings' },
                ]}
              />
            </div>

            <CardContent>
              {tab === 'documents' && (
                <div className="space-y-4">
                  <div
                    onClick={() => !uploading && fileRef.current?.click()}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault();
                      void onUpload(e.dataTransfer.files);
                    }}
                    className="flex cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed border-line bg-canvas/50 px-4 py-7 text-center transition-colors hover:border-brand-300 hover:bg-brand-50/30"
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => e.key === 'Enter' && fileRef.current?.click()}
                  >
                    {uploading ? <Loader2 className="h-5 w-5 animate-spin text-brand-500" /> : <Upload className="h-5 w-5 text-ink-400" />}
                    <p className="mt-2 text-[12.5px] font-medium text-ink-700">
                      {uploading ? 'Uploading and indexing…' : <>Drop documents here, or <span className="text-brand-600">browse</span></>}
                    </p>
                    <p className="mt-0.5 text-[10.5px] text-muted">PDF, DOCX, TXT, CSV, MD · up to 25 MB per file</p>
                    <input ref={fileRef} type="file" multiple accept={ACCEPTED} className="hidden" onChange={(e) => void onUpload(e.target.files)} />
                  </div>

                  <form onSubmit={onIngestUrl} className="flex flex-col gap-2 sm:flex-row">
                    <div className="relative flex-1">
                      <Globe className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-400" />
                      <Input
                        placeholder="https://yourcompany.com/faq – ingest a webpage"
                        value={urlInput}
                        onChange={(e) => setUrlInput(e.target.value)}
                        className="h-9 pl-8 text-xs"
                      />
                    </div>
                    <Button type="submit" variant="outline" size="md" disabled={!urlInput.trim() || uploading} leftIcon={<Link2 className="h-3.5 w-3.5" />}>
                      Ingest URL
                    </Button>
                  </form>

                  <div className="flex items-center justify-between gap-3 border-t border-line pt-3">
                    <div className="relative">
                      <Search className="absolute left-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-ink-400" />
                      <Input placeholder="Search documents…" value={docQuery} onChange={(e) => setDocQuery(e.target.value)} className="h-8 w-52 pl-7 text-xs" />
                    </div>
                    <p className="text-[10.5px] text-ink-400">{docs.length} documents · indexed synchronously</p>
                  </div>

                  <DataTable<KnowledgeDocument>
                    rows={filteredDocs}
                    rowKey={(d) => d.id}
                    onRowClick={(d) => setPreviewDoc(d)}
                    empty={<EmptyState compact icon={<FileText className="h-4 w-4" />} title="No documents yet" description="Upload a document to build the agent's knowledge." />}
                    columns={[
                      {
                        key: 'name',
                        header: 'Document',
                        render: (d) => (
                          <div className="flex items-center gap-2.5">
                            <span className="flex h-7 w-7 items-center justify-center rounded border border-line bg-canvas text-ink-400">
                              {d.type === 'url' ? <Globe className="h-3.5 w-3.5" /> : <FileText className="h-3.5 w-3.5" />}
                            </span>
                            <div className="min-w-0">
                              <p className="max-w-[240px] truncate text-[12px] font-medium text-ink-800">{d.name}</p>
                              <p className="text-[10px] uppercase text-ink-400">{d.type} · {d.sizeKb ? `${d.sizeKb} KB` : 'web'}</p>
                            </div>
                          </div>
                        ),
                      },
                      { key: 'status', header: 'Processing', render: (d) => <DocumentStatusBadge status={d.status} /> },
                      { key: 'chunks', header: 'Chunks', render: (d) => <span className="num text-[11px] text-ink-600">{d.chunks || '—'}</span> },
                      {
                        key: 'embedding',
                        header: 'Embedding',
                        render: (d) => (
                          <span className="flex items-center gap-1.5 text-[11px] capitalize text-ink-500">
                            <span className={`h-1.5 w-1.5 rounded-full ${d.embeddingStatus === 'complete' ? 'bg-emerald-500' : d.embeddingStatus === 'failed' ? 'bg-red-500' : d.embeddingStatus === 'processing' ? 'bg-amber-500' : 'bg-ink-300'}`} />
                            {d.embeddingStatus}
                          </span>
                        ),
                      },
                      { key: 'uploaded', header: 'Uploaded', render: (d) => <span className="whitespace-nowrap text-[11px] text-muted">{formatDate(d.uploadedAt)}</span> },
                      {
                        key: 'actions',
                        header: '',
                        headerClassName: 'text-right',
                        className: 'text-right',
                        render: (d) => (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              void removeDocument(selected.id, d.id).catch((err) => setActionError(apiErrorMessage(err, 'Could not remove the document.')));
                            }}
                            className="rounded-md p-1.5 text-ink-400 hover:bg-red-50 hover:text-red-600"
                            title="Remove document"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        ),
                      },
                    ]}
                  />
                </div>
              )}

              {tab === 'retrieval' && (
                <div className="space-y-4">
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <Input
                      placeholder="Ask a question the agent might receive…"
                      value={retrievalQuery}
                      onChange={(e) => setRetrievalQuery(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && void runRetrieval()}
                      className="flex-1"
                    />
                    <Button disabled={!retrievalQuery.trim() || retrievalLoading} onClick={() => void runRetrieval()} loading={retrievalLoading}>
                      Run test
                    </Button>
                  </div>

                  {!ranQuery ? (
                    <EmptyState compact icon={<Sparkles className="h-4 w-4" />} title="Test retrieval before deployment" description={`Run a sample question against ${selected.name}. The top matching chunks are returned with a relevance score.`} />
                  ) : retrievalResults.length === 0 ? (
                    <EmptyState compact icon={<Search className="h-4 w-4" />} title="No matches" description="No indexed chunk matched that query. Try different words, or upload more documents." />
                  ) : (
                    <div className="space-y-2.5">
                      <p className="text-[11px] text-muted">{retrievalResults.length} result{retrievalResults.length === 1 ? '' : 's'} for “{ranQuery}”</p>
                      {retrievalResults.map((r) => (
                        <div key={r.chunk_id} className="rounded-lg border border-line bg-white p-3.5">
                          <div className="flex items-center justify-between gap-2">
                            <p className="flex items-center gap-1.5 text-[12px] font-medium text-ink-800">
                              <FileText className="h-3.5 w-3.5 text-ink-400" /> {r.document_name}
                            </p>
                            <Badge variant="brand" className="font-mono">{r.score.toFixed(2)} relevance</Badge>
                          </div>
                          <p className="mt-1.5 line-clamp-4 text-[11.5px] leading-relaxed text-ink-600">{r.content}</p>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="rounded-md border border-line bg-canvas/60 p-3 text-[11px] leading-relaxed text-muted">
                    Retrieval is lexical (BM25-style) over your indexed chunks. Cross-language matching improves when a
                    Sarvam embedding model is available.
                  </div>
                </div>
              )}

              {tab === 'agents' && (
                <div className="space-y-3">
                  <p className="text-[11.5px] text-muted">Agents using this knowledge base can retrieve from it during a conversation.</p>
                  {agents.length === 0 ? (
                    <EmptyState compact icon={<BookOpen className="h-4 w-4" />} title="No agents yet" description="Create an agent to attach this knowledge base." />
                  ) : (
                    agents.map((agent) => {
                      const linked = selected.agentIds.includes(agent.id);
                      return (
                        <div key={agent.id} className="flex items-center justify-between gap-3 rounded-lg border border-line p-3">
                          <div className="min-w-0">
                            <p className="truncate text-[12.5px] font-medium text-ink-800">{agent.name}</p>
                            <p className="text-[10.5px] text-muted">{agent.status} · {agent.knowledgeBaseIds.length} knowledge base{agent.knowledgeBaseIds.length === 1 ? '' : 's'}</p>
                          </div>
                          <Toggle checked={linked} onChange={() => void toggleAgent(agent.id)} label="" />
                        </div>
                      );
                    })
                  )}
                </div>
              )}

              {tab === 'settings' && (
                <div className="max-w-xl space-y-4">
                  <Field label="Knowledge base name">
                    <Input value={editName} onChange={(e) => setEditName(e.target.value)} />
                  </Field>
                  <Field label="Description" hint="The agent reads this to decide when to query the knowledge base.">
                    <Textarea rows={4} value={editDescription} onChange={(e) => setEditDescription(e.target.value)} />
                  </Field>
                  <div className="flex items-center justify-between border-t border-line pt-4">
                    <Button
                      disabled={!editName.trim()}
                      onClick={() => {
                        void updateKnowledgeBase(selected.id, { name: editName, description: editDescription })
                          .then(() => notify('Knowledge base updated.'))
                          .catch((err) => setActionError(apiErrorMessage(err, 'Could not save changes.')));
                      }}
                    >
                      Save changes
                    </Button>
                    <Button variant="danger" onClick={() => setDeleteKbOpen(true)} leftIcon={<Trash2 className="h-3.5 w-3.5" />}>
                      Delete knowledge base
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Create modal */}
      {createModal}

      {/* Document preview */}
      <Modal open={!!previewDoc} onClose={() => setPreviewDoc(null)} title={previewDoc?.name} description="Document details and processing pipeline.">
        {previewDoc && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-2 text-[11.5px] sm:grid-cols-4">
              {[
                ['Type', previewDoc.type.toUpperCase()],
                ['Size', previewDoc.sizeKb ? `${previewDoc.sizeKb} KB` : 'Web'],
                ['Chunks', previewDoc.chunks || '0'],
                ['Tokens', formatNumber(previewDoc.tokens)],
              ].map(([k, v]) => (
                <div key={k} className="rounded-md border border-line bg-canvas/60 p-2.5">
                  <p className="text-[9.5px] uppercase tracking-wide text-ink-400">{k}</p>
                  <p className="mt-0.5 font-medium text-ink-800">{v}</p>
                </div>
              ))}
            </div>

            <div className="rounded-lg border border-line">
              <p className="border-b border-line px-3 py-2 text-[11px] font-medium text-ink-700">Pipeline</p>
              <ol className="divide-y divide-line">
                {[
                  { label: 'Uploaded', done: true, detail: formatDate(previewDoc.uploadedAt) },
                  { label: 'Chunking', done: previewDoc.status === 'indexed', detail: previewDoc.chunks ? `${previewDoc.chunks} chunks` : 'Pending' },
                  { label: 'Embedding', done: previewDoc.embeddingStatus === 'complete', detail: previewDoc.embeddingStatus },
                  { label: 'Retrievable', done: previewDoc.status === 'indexed', detail: previewDoc.status === 'indexed' ? 'Available to agents' : 'Not yet' },
                ].map((stage) => (
                  <li key={stage.label} className="flex items-center justify-between px-3 py-2 text-[11.5px]">
                    <span className="flex items-center gap-2 text-ink-700">
                      <span className={`flex h-4 w-4 items-center justify-center rounded-full border ${stage.done ? 'border-emerald-200 bg-emerald-50 text-emerald-600' : 'border-ink-200 text-ink-300'}`}>
                        {stage.done ? <Check className="h-2.5 w-2.5" /> : <span className="h-1 w-1 rounded-full bg-ink-300" />}
                      </span>
                      {stage.label}
                    </span>
                    <span className="capitalize text-muted">{stage.detail}</span>
                  </li>
                ))}
              </ol>
            </div>

            <p className="rounded-md border border-line bg-canvas/60 p-3 text-[10.5px] leading-relaxed text-muted">
              Extracted text stays on the server. Use the Retrieval tab to inspect the chunks that agents receive.
            </p>
          </div>
        )}
      </Modal>

      {/* Delete KB */}
      <Modal
        open={deleteKbOpen}
        onClose={() => setDeleteKbOpen(false)}
        title="Delete knowledge base"
        footer={
          <>
            <Button variant="outline" onClick={() => setDeleteKbOpen(false)}>Cancel</Button>
            <Button
              variant="danger"
              onClick={() => {
                void deleteKnowledgeBase(selected.id)
                  .then(() => {
                    setDeleteKbOpen(false);
                    setSelectedId(knowledgeBases.find((k) => k.id !== selected.id)?.id ?? '');
                  })
                  .catch((err) => setActionError(apiErrorMessage(err, 'Could not delete this knowledge base. Detach it from agents first.')));
              }}
            >
              Delete permanently
            </Button>
          </>
        }
      >
        <p className="text-sm text-ink-600">
          Delete <strong className="text-ink-900">{selected.name}</strong>? Agents linked to it will lose access to these
          documents. This cannot be undone.
        </p>
      </Modal>
    </div>
  );
};
