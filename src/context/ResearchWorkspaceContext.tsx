import React, { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { apiDelete, apiGet, apiPatch, apiPost, apiPut } from '../lib/api.ts';
import { useAuth } from './AuthContext.tsx';
import type {
  DomainTag,
  NotebookItemType,
  ResearchNotebookRecord,
  ViewpointRecord,
} from '../types/research.ts';

export interface SaveToNotebookDraft {
  itemType: NotebookItemType;
  viewpointId?: string | null;
  viewpoint?: ViewpointRecord | null;
  title: string;
  excerpt: string;
  defaultNote?: string;
  metadata?: Record<string, unknown>;
}

interface ResearchWorkspaceContextValue {
  // Watchlist
  followedLeaderIds: string[];
  followedDomains: DomainTag[];
  watchlistLoaded: boolean;
  watchlistError: string | null;
  dismissWatchlistError: () => void;
  refreshWorkspace: (beforeRefresh?: () => Promise<void>) => Promise<void>;
  isLeaderFollowed: (leaderId: string) => boolean;
  isDomainFollowed: (domain: DomainTag) => boolean;
  toggleLeaderFollow: (leaderId: string) => Promise<void>;
  toggleDomainFollow: (domain: DomainTag) => Promise<void>;

  // Thesis Notebooks
  notebooks: ResearchNotebookRecord[];
  notebooksLoading: boolean;
  notebooksLoadFailed: boolean;
  createNotebook: (input: {
    title: string;
    thesisSummary?: string;
    domainTag?: DomainTag;
  }) => Promise<ResearchNotebookRecord>;
  updateNotebook: (
    notebookId: string,
    patch: { title?: string; thesisSummary?: string | null; domainTag?: DomainTag; tracking?: ResearchNotebookRecord['tracking']; markReadId?: string }
  ) => Promise<void>;
  deleteNotebook: (notebookId: string) => Promise<void>;
  addItemToNotebook: (
    notebookId: string,
    input: SaveToNotebookDraft & { personalNote?: string }
  ) => Promise<void>;
  updateItemNote: (notebookId: string, itemId: string, personalNote: string) => Promise<void>;
  deleteNotebookItem: (notebookId: string, itemId: string) => Promise<void>;

  // Global Quick-Save Modal
  saveDraft: SaveToNotebookDraft | null;
  openSaveToNotebook: (draft: SaveToNotebookDraft) => void;
  closeSaveToNotebook: () => void;
}

const GUEST_WATCHLIST_KEY = 'listen_leaders_guest_watchlist_v1';
const GUEST_NOTEBOOKS_KEY = 'listen_leaders_guest_notebooks_v1';

const ResearchWorkspaceContext = createContext<ResearchWorkspaceContextValue | null>(null);

type Watchlist = { leaderIds: string[]; domains: DomainTag[] };

function createWorkspaceSession(signedIn: boolean) {
  const empty: Watchlist = { leaderIds: [], domains: [] };
  return {
    signedIn,
    desired: empty,
    confirmed: empty,
    revision: 0,
    ready: false,
    refreshes: 0,
    needsStarterNotebook: signedIn,
  };
}

function loadGuestWatchlist(): Watchlist {
  try {
    const raw = localStorage.getItem(GUEST_WATCHLIST_KEY);
    if (!raw) return { leaderIds: [], domains: [] };
    const parsed = JSON.parse(raw) as { leaderIds?: string[]; domains?: DomainTag[] };
    return {
      leaderIds: Array.isArray(parsed.leaderIds) ? parsed.leaderIds : [],
      domains: Array.isArray(parsed.domains) ? parsed.domains : [],
    };
  } catch {
    return { leaderIds: [], domains: [] };
  }
}

function loadGuestNotebooks(): ResearchNotebookRecord[] {
  try {
    const raw = localStorage.getItem(GUEST_NOTEBOOKS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as ResearchNotebookRecord[];
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // Fallback to starter notebook
  }
  const now = new Date().toISOString();
  return [
    {
      id: 'local-default-notebook',
      title: '2027 AI 算力、电力与具身智能投资备忘录',
      thesisSummary:
        '核心跟踪未来 12-36 个月内推理成本曲线、北美电网基荷瓶颈与世界模型在工厂场景的真实转化节奏。',
      domainTag: 'AI与世界模型',
      createdAt: now,
      updatedAt: now,
      items: [],
    },
  ];
}

export function ResearchWorkspaceProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const uid = user?.uid;
  const provider = user?.authProvider;
  const session = useMemo(() => createWorkspaceSession(Boolean(uid)), [uid, provider]);
  const activeSession = useRef<typeof session | null>(null);
  const pendingByAccount = useRef(new Map<string, Promise<void>>());
  const [watchlist, setWatchlist] = useState(session.desired);
  const { leaderIds: followedLeaderIds, domains: followedDomains } = watchlist;
  const [watchlistLoaded, setWatchlistLoaded] = useState(false);
  const [watchlistError, setWatchlistError] = useState<string | null>(null);
  const [notebooks, setNotebooks] = useState<ResearchNotebookRecord[]>([]);
  const [notebooksLoading, setNotebooksLoading] = useState(false);
  const [notebooksLoadFailed, setNotebooksLoadFailed] = useState(false);
  const [saveDraft, setSaveDraft] = useState<SaveToNotebookDraft | null>(null);

  useLayoutEffect(() => {
    activeSession.current = session;
    setWatchlist(session.desired);
    setWatchlistLoaded(false);
    setWatchlistError(null);
    setNotebooks([]);
    setNotebooksLoading(session.signedIn);
    setNotebooksLoadFailed(false);
    setSaveDraft(null);
    return () => { activeSession.current = null; };
  }, [session]);

  const enqueueCloudTask = useCallback(<T,>(execute: (isCurrent: () => boolean) => Promise<T>) => {
    const isCurrent = () => activeSession.current === session;
    if (!uid || !isCurrent()) return Promise.reject(new Error('登录状态已变更。'));
    const tasks = pendingByAccount.current;
    // A new login to the same account must wait for requests already sent by the old session.
    const task = (tasks.get(uid) ?? Promise.resolve()).then(() => {
      if (!isCurrent()) throw new Error('登录状态已变更。');
      return execute(isCurrent);
    });
    const settled = task.then(() => {}, () => {}).finally(() => {
      if (tasks.get(uid) === settled) tasks.delete(uid);
    });
    tasks.set(uid, settled);
    return task;
  }, [session, uid]);

  const refreshWorkspace = useCallback((beforeRefresh?: () => Promise<void>) => {
    const isCurrent = () => activeSession.current === session;
    if (!isCurrent() || !session.signedIn) return Promise.reject(new Error('登录状态已变更。'));
    session.refreshes += 1;
    setWatchlistLoaded(false);
    setNotebooksLoading(true);

    // Import/refresh, full watchlist writes and notebook mutations share the account queue.
    return enqueueCloudTask(async () => {
      await beforeRefresh?.();
      if (!isCurrent()) throw new Error('登录状态已变更。');
      const [wl, nb] = await Promise.allSettled([
        apiGet<Watchlist>('/api/watchlist', { fresh: true }),
        apiGet<{ notebooks: ResearchNotebookRecord[]; persisted?: boolean }>('/api/notebooks', { fresh: true }),
      ]);
      if (!isCurrent()) return;
      session.ready = wl.status === 'fulfilled';
      if (wl.status === 'fulfilled') {
        session.desired = session.confirmed = { leaderIds: wl.value.leaderIds ?? [], domains: wl.value.domains ?? [] };
        setWatchlist(session.desired);
        setWatchlistError(null);
      } else {
        setWatchlistError('关注列表未能加载。');
      }
      try {
        if (nb.status === 'rejected') throw nb.reason;
        // Older servers could return a successful-looking empty response for a stale session.
        if (nb.value.persisted === false) throw new Error('登录已失效，未能读取云端研报。');
        let books = nb.value.notebooks;
        if (session.needsStarterNotebook && books.length === 0) {
          const { notebook } = await apiPost<{ notebook: ResearchNotebookRecord }>('/api/notebooks', {
            title: '2027 AI 算力、电力与具身智能投资备忘录',
            thesisSummary: '核心跟踪未来 12-36 个月内推理成本曲线、北美电网基荷瓶颈与世界模型在工厂场景的真实转化节奏。',
            domainTag: 'AI与世界模型',
          });
          books = [notebook];
        }
        if (isCurrent()) {
          session.needsStarterNotebook = false;
          setNotebooks(books);
          setNotebooksLoadFailed(false);
        }
      } catch (error) {
        if (isCurrent()) setNotebooksLoadFailed(true);
        throw error;
      }
      if (wl.status === 'rejected') throw wl.reason;
    }).finally(() => {
      session.refreshes -= 1;
      if (isCurrent() && session.refreshes === 0) {
        setWatchlistLoaded(session.ready);
        setNotebooksLoading(false);
      }
    });
  }, [enqueueCloudTask, session]);

  useEffect(() => {
    if (!session.signedIn) {
      session.desired = session.confirmed = loadGuestWatchlist();
      session.ready = true;
      setWatchlist(session.desired);
      setWatchlistLoaded(true);
      setNotebooks(loadGuestNotebooks());
      return;
    }
    void refreshWorkspace().catch(err => console.error('Failed to load workspace state:', err));
  }, [session, refreshWorkspace]);

  const changeWatchlist = useCallback((change: (current: Watchlist) => Watchlist) => {
    const isCurrent = () => activeSession.current === session;
    if (!isCurrent() || !session.ready || session.refreshes > 0) return Promise.resolve();
    const next = change(session.desired);
    const revision = ++session.revision;
    session.desired = next;
    setWatchlist(next);
    setWatchlistError(null);

    if (!session.signedIn) {
      try {
        localStorage.setItem(GUEST_WATCHLIST_KEY, JSON.stringify(next));
        session.confirmed = next;
      } catch {
        session.desired = session.confirmed;
        setWatchlist(session.confirmed);
        setWatchlistError('关注保存失败：本机存储不可用。');
      }
      return Promise.resolve();
    }

    // Each PUT replaces the entire list. Send snapshots in order and only roll back the final failed intent.
    return enqueueCloudTask(async () => {
      try {
        session.confirmed = await apiPut<Watchlist>('/api/watchlist', next);
      } catch {
        if (isCurrent() && revision === session.revision) {
          session.desired = session.confirmed;
          setWatchlist(session.confirmed);
          setWatchlistError('关注保存失败，已恢复为上次保存的关注列表。请重新操作。');
        }
      }
    }).catch(() => { /* Queued action discarded after a session change. */ });
  }, [enqueueCloudTask, session]);

  const toggleLeaderFollow = useCallback((leaderId: string) => changeWatchlist(current => ({
    ...current,
    leaderIds: current.leaderIds.includes(leaderId)
      ? current.leaderIds.filter(id => id !== leaderId) : [...current.leaderIds, leaderId],
  })), [changeWatchlist]);

  const toggleDomainFollow = useCallback((domain: DomainTag) => changeWatchlist(current => ({
    ...current,
    domains: current.domains.includes(domain)
      ? current.domains.filter(value => value !== domain) : [...current.domains, domain],
  })), [changeWatchlist]);

  const saveGuestNotebooks = (next: ResearchNotebookRecord[]) => {
    try {
      localStorage.setItem(GUEST_NOTEBOOKS_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const mutateNotebooks = useCallback((persist: (() => Promise<unknown>) | null, apply: () => void) => {
    if (!persist) {
      apply();
      return Promise.resolve();
    }
    return enqueueCloudTask(async (isCurrent) => {
      await persist();
      if (!isCurrent()) throw new Error('登录状态已变更。');
      apply();
    });
  }, [enqueueCloudTask]);

  const createNotebook = useCallback(
    async (input: { title: string; thesisSummary?: string; domainTag?: DomainTag }) => {
      if (user) {
        return enqueueCloudTask(async (isCurrent) => {
          const { notebook } = await apiPost<{ notebook: ResearchNotebookRecord }>('/api/notebooks', {
            title: input.title,
            thesisSummary: input.thesisSummary ?? null,
            domainTag: input.domainTag ?? 'AI与世界模型',
          });
          if (!isCurrent()) throw new Error('登录状态已变更。');
          setNotebooks((prev) => [notebook, ...prev]);
          return notebook;
        });
      }
      const now = new Date().toISOString();
      const created: ResearchNotebookRecord = {
        id: `local-nb-${Date.now()}`,
        title: input.title.trim(),
        thesisSummary: input.thesisSummary?.trim() || null,
        domainTag: input.domainTag ?? 'AI与世界模型',
        createdAt: now,
        updatedAt: now,
        items: [],
      };
      setNotebooks((prev) => {
        const next = [created, ...prev];
        saveGuestNotebooks(next);
        return next;
      });
      return created;
    },
    [enqueueCloudTask, user]
  );

  const updateNotebook = useCallback(
    async (
      notebookId: string,
      patch: { title?: string; thesisSummary?: string | null; domainTag?: DomainTag; tracking?: ResearchNotebookRecord['tracking']; markReadId?: string }
    ) => mutateNotebooks(user ? () => apiPatch(`/api/notebooks/${encodeURIComponent(notebookId)}`, patch) : null, () => {
      setNotebooks((prev) => {
        const next = prev.map((nb) =>
          nb.id === notebookId
            ? {
                ...nb,
                tracking: patch.tracking === undefined ? nb.tracking : patch.tracking,
                readIds: patch.markReadId ? Array.from(new Set([...(nb.readIds ?? []), patch.markReadId])) : nb.readIds,
                title: patch.title !== undefined ? patch.title.trim() : nb.title,
                thesisSummary:
                  patch.thesisSummary !== undefined ? patch.thesisSummary : nb.thesisSummary,
                domainTag: patch.domainTag !== undefined ? patch.domainTag : nb.domainTag,
                updatedAt: new Date().toISOString(),
              }
            : nb
        );
        if (!user) saveGuestNotebooks(next);
        return next;
      });
    }),
    [mutateNotebooks, user]
  );

  const deleteNotebook = useCallback(
    (notebookId: string) => mutateNotebooks(user ? () => apiDelete(`/api/notebooks/${encodeURIComponent(notebookId)}`) : null, () => {
      setNotebooks((prev) => {
        const next = prev.filter((nb) => nb.id !== notebookId);
        if (!user) saveGuestNotebooks(next);
        return next;
      });
    }),
    [mutateNotebooks, user]
  );

  const addItemToNotebook = useCallback(
    async (notebookId: string, input: SaveToNotebookDraft & { personalNote?: string }) => {
      if (user) {
        return enqueueCloudTask(async (isCurrent) => {
          const { item } = await apiPost<{ item: ResearchNotebookRecord['items'][number] }>(
            `/api/notebooks/${encodeURIComponent(notebookId)}/items`,
            {
              itemType: input.itemType,
              viewpointId: input.viewpointId ?? null,
              title: input.title,
              excerpt: input.excerpt,
              personalNote: input.personalNote?.trim() || null,
              metadata: input.metadata ?? {},
            }
          );
          if (!isCurrent()) throw new Error('登录状态已变更。');
          setNotebooks((prev) => prev.map((nb) => nb.id === notebookId
            ? { ...nb, updatedAt: new Date().toISOString(), items: [item, ...nb.items] }
            : nb));
        });
      }

      const createdItem: ResearchNotebookRecord['items'][number] = {
        id: `local-item-${Date.now()}`,
        notebookId,
        itemType: input.itemType,
        viewpointId: input.viewpointId ?? null,
        title: input.title.trim(),
        excerpt: input.excerpt.trim(),
        personalNote: input.personalNote?.trim() || null,
        metadata: input.metadata ?? {},
        createdAt: new Date().toISOString(),
        viewpoint: input.viewpoint ?? null,
      };
      setNotebooks((prev) => {
        const next = prev.map((nb) =>
          nb.id === notebookId
            ? {
                ...nb,
                updatedAt: new Date().toISOString(),
                items: [createdItem, ...nb.items],
              }
            : nb
        );
        saveGuestNotebooks(next);
        return next;
      });
    },
    [enqueueCloudTask, user]
  );

  const updateItemNote = useCallback(
    (notebookId: string, itemId: string, personalNote: string) => mutateNotebooks(user ? () => apiPatch(
      `/api/notebooks/items/${encodeURIComponent(itemId)}`, { personalNote: personalNote.trim() || null }
    ) : null, () => {
      setNotebooks((prev) => {
        const next = prev.map((nb) =>
          nb.id === notebookId
            ? {
                ...nb,
                items: nb.items.map((it) =>
                  it.id === itemId ? { ...it, personalNote: personalNote.trim() || null } : it
                ),
              }
            : nb
        );
        if (!user) saveGuestNotebooks(next);
        return next;
      });
    }),
    [mutateNotebooks, user]
  );

  const deleteNotebookItem = useCallback(
    (notebookId: string, itemId: string) => mutateNotebooks(user ? () => apiDelete(`/api/notebooks/items/${encodeURIComponent(itemId)}`) : null, () => {
      setNotebooks((prev) => {
        const next = prev.map((nb) =>
          nb.id === notebookId
            ? {
                ...nb,
                items: nb.items.filter((it) => it.id !== itemId),
              }
            : nb
        );
        if (!user) saveGuestNotebooks(next);
        return next;
      });
    }),
    [mutateNotebooks, user]
  );

  return (
    <ResearchWorkspaceContext.Provider
      value={{
        followedLeaderIds,
        followedDomains,
        watchlistLoaded,
        watchlistError,
        dismissWatchlistError: () => setWatchlistError(null),
        refreshWorkspace,
        isLeaderFollowed: (id) => followedLeaderIds.includes(id),
        isDomainFollowed: (d) => followedDomains.includes(d),
        toggleLeaderFollow,
        toggleDomainFollow,
        notebooks,
        notebooksLoading,
        notebooksLoadFailed,
        createNotebook,
        updateNotebook,
        deleteNotebook,
        addItemToNotebook,
        updateItemNote,
        deleteNotebookItem,
        saveDraft,
        openSaveToNotebook: (draft) => setSaveDraft(draft),
        closeSaveToNotebook: () => setSaveDraft(null),
      }}
    >
      {children}
    </ResearchWorkspaceContext.Provider>
  );
}

export function useResearchWorkspace() {
  const ctx = useContext(ResearchWorkspaceContext);
  if (!ctx) {
    throw new Error('useResearchWorkspace must be used within ResearchWorkspaceProvider');
  }
  return ctx;
}
