import React, { lazy, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  Activity,
  BellPlus,
  ArrowUp,
  Award,
  BookMarked,
  FlaskConical,
  Globe,
  Grid2x2,
  LogIn,
  LogOut,
  Menu,
  MessageSquare,
  Moon,
  Scale,
  Search,
  Sun,
  Users,
  X,
} from 'lucide-react';
import { AuthProvider, useAuth } from './context/AuthContext.tsx';
import { LanguageProvider, useLanguage } from './context/LanguageContext.tsx';
import { ResearchWorkspaceProvider, useResearchWorkspace } from './context/ResearchWorkspaceContext.tsx';
import { apiGet, getCachedApiGet, invalidateApiCache } from './lib/api.ts';
import type { LeaderRecord, ViewpointRecord } from './types/research.ts';
import { PulseFeedView } from './components/PulseFeedView.tsx';
import { LazyContent, LazyDialog } from './components/LazyContent.tsx';
import { WorkspaceDialog } from './components/WorkspaceDialog.tsx';

const loadHorizonMatrix = () => import('./components/HorizonMatrixView.tsx');
const loadCredibilityLeaderboard = () => import('./components/CredibilityLeaderboardView.tsx');
const loadPaperProductBridge = () => import('./components/PaperProductBridgeView.tsx');
const loadLeaderProfile = () => import('./components/LeaderProfileView.tsx');
const loadLeaderChat = () => import('./components/LeaderChatView.tsx');
const loadThesisNotebook = () => import('./components/ThesisNotebookView.tsx');
const loadRagSearch = () => import('./components/RagSearchView.tsx');
const loadTopicWatch = () => import('./components/TopicWatchView.tsx');

const HorizonMatrixView = lazy(() => loadHorizonMatrix().then(m => ({ default: m.HorizonMatrixView })));
const CredibilityLeaderboardView = lazy(() => loadCredibilityLeaderboard().then(m => ({ default: m.CredibilityLeaderboardView })));
const PaperProductBridgeView = lazy(() => loadPaperProductBridge().then(m => ({ default: m.PaperProductBridgeView })));
const LeaderProfileView = lazy(() => loadLeaderProfile().then(m => ({ default: m.LeaderProfileView })));
const LeaderChatView = lazy(() => loadLeaderChat().then(m => ({ default: m.LeaderChatView })));
const ThesisNotebookView = lazy(() => loadThesisNotebook().then(m => ({ default: m.ThesisNotebookView })));
const RagSearchView = lazy(() => loadRagSearch().then(m => ({ default: m.RagSearchView })));
const TopicWatchView = lazy(() => loadTopicWatch().then(m => ({ default: m.TopicWatchView })));
const AdminPortalShell = lazy(() => import('./components/AdminPortalShell.tsx').then(m => ({ default: m.AdminPortalShell })));
const AuthModal = lazy(() => import('./components/AuthModal.tsx').then(m => ({ default: m.AuthModal })));
const EvidenceDrawer = lazy(() => import('./components/EvidenceDrawer.tsx').then(m => ({ default: m.EvidenceDrawer })));
const PkModal = lazy(() => import('./components/PkModal.tsx').then(m => ({ default: m.PkModal })));
const SaveToNotebookModal = lazy(() => import('./components/SaveToNotebookModal.tsx').then(m => ({ default: m.SaveToNotebookModal })));
const CommandPaletteModal = lazy(() => import('./components/CommandPaletteModal.tsx').then(m => ({ default: m.CommandPaletteModal })));

type NavTab = 'pulse' | 'matrix' | 'credibility' | 'bridge' | 'leaders' | 'chat' | 'notebooks' | 'rag' | 'topics';

const tabPrefetch: Partial<Record<NavTab, { chunk: () => Promise<unknown>; url?: string }>> = {
  topics: { chunk: loadTopicWatch },
  matrix: { chunk: loadHorizonMatrix, url: '/api/horizon-matrix' },
  credibility: { chunk: loadCredibilityLeaderboard, url: '/api/leaderboard/credibility' },
  bridge: { chunk: loadPaperProductBridge, url: '/api/paper-product-bridges' },
  leaders: { chunk: loadLeaderProfile },
  chat: { chunk: loadLeaderChat },
  notebooks: { chunk: loadThesisNotebook },
  rag: { chunk: loadRagSearch },
};

const NAV_GROUPS: Array<{
  groupZh: string;
  groupEn: string;
  items: Array<{
    id: NavTab;
    labelZh: string;
    labelEn: string;
    icon: React.ComponentType<{ className?: string }>;
  }>;
}> = [
  {
    groupZh: '核心投研',
    groupEn: 'Research',
    items: [
      { id: 'pulse', labelZh: '近期异动流', labelEn: 'Pulse Feed', icon: Activity },
      { id: 'topics', labelZh: '话题追踪', labelEn: 'Topic Watch', icon: BellPlus },
      { id: 'matrix', labelZh: '预测时间线', labelEn: 'Forecast Timeline', icon: Grid2x2 },
      { id: 'credibility', labelZh: '预测信用榜', labelEn: 'Track Record', icon: Award },
      { id: 'bridge', labelZh: '科研→产业追踪', labelEn: 'Lab to Market', icon: FlaskConical },
      { id: 'leaders', labelZh: '大佬思想库', labelEn: 'Leaders', icon: Users },
    ],
  },
  {
    groupZh: '推演与沉淀',
    groupEn: 'Synthesis',
    items: [
      { id: 'chat', labelZh: 'AI 推演与圆桌', labelEn: 'AI Analysis & Roundtable', icon: MessageSquare },
      { id: 'notebooks', labelZh: '个人研报本', labelEn: 'Notebooks', icon: BookMarked },
      { id: 'rag', labelZh: '跨大佬问答', labelEn: 'Ask Leaders', icon: Search },
    ],
  },
];

const NAV_ITEMS = NAV_GROUPS.flatMap((g) => g.items);

function tabFromLocation(): NavTab {
  const param = new URLSearchParams(window.location.search).get('tab');
  return NAV_ITEMS.find(item => item.id === param)?.id ?? 'pulse';
}

function RootRouter() {
  const [pathname, setPathname] = useState<string>(() =>
    typeof window !== 'undefined' ? window.location.pathname : '/'
  );
  const [pendingChatLeaderId, setPendingChatLeaderId] = useState<string | null>(null);

  // Dual Theme (Light / Dark) synced to <html class="dark">
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return localStorage.getItem('theme') === 'dark';
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    localStorage.setItem('theme', darkMode ? 'dark' : 'light');
  }, [darkMode]);

  useEffect(() => {
    const onPopState = () => setPathname(window.location.pathname);
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback((nextPath: string) => {
    if (typeof window === 'undefined') return;
    if (window.location.pathname + window.location.search !== nextPath) {
      window.history.pushState({}, '', nextPath);
    }
    setPathname(window.location.pathname);
  }, []);

  if (pathname.startsWith('/admin')) {
    return (
      <LazyContent onReturnHome={() => navigate('/')}>
        <AdminPortalShell
          darkMode={darkMode}
          onToggleDarkMode={() => setDarkMode((d) => !d)}
          onNavigateUserApp={(chatLeaderId) => {
            invalidateApiCache();
            if (chatLeaderId) {
              setPendingChatLeaderId(chatLeaderId);
            }
            navigate('/');
          }}
        />
      </LazyContent>
    );
  }

  return (
    <WorkspaceShell
      darkMode={darkMode}
      onToggleDarkMode={() => setDarkMode((d) => !d)}
      initialPendingChatLeaderId={pendingChatLeaderId}
      onClearPendingChatLeader={() => setPendingChatLeaderId(null)}
    />
  );
}

interface WorkspaceShellProps {
  darkMode: boolean;
  onToggleDarkMode: () => void;
  initialPendingChatLeaderId: string | null;
  onClearPendingChatLeader: () => void;
}

function BackToTopButton({ label, shortLabel }: { label: string; shortLabel: string }) {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(() => {
        setVisible(window.scrollY > 640);
        ticking = false;
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  if (!visible) return null;
  return (
    <button
      type="button"
      onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      aria-label={label}
      title={label}
      className="fixed bottom-[calc(1.5rem+env(safe-area-inset-bottom))] right-6 z-20 inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white/95 px-3 py-2 text-xs font-medium text-slate-700 shadow-md hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900/95 dark:text-slate-200"
    >
      <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
      <span className="hidden sm:inline">{shortLabel}</span>
    </button>
  );
}

function WorkspaceShell({
  darkMode,
  onToggleDarkMode,
  initialPendingChatLeaderId,
  onClearPendingChatLeader,
}: WorkspaceShellProps) {
  const { user, authModalOpen, openAuthModal, closeAuthModal, signOutUser, authError } = useAuth();
  const { lang, toggleLang, t } = useLanguage();
  const { notebooks, watchlistLoaded, watchlistError, dismissWatchlistError, refreshWorkspace, saveDraft, closeSaveToNotebook } = useResearchWorkspace();
  const [activeTab, setActiveTab] = useState<NavTab>(tabFromLocation);
  const tabRef = useRef(activeTab);
  const [visitedPulse, setVisitedPulse] = useState(activeTab === 'pulse');
  const [visitedTopics, setVisitedTopics] = useState(activeTab === 'topics');
  const [briefingOpen, setBriefingOpen] = useState(false);
  const pulseScroll = useRef(0);
  const [selectedLeaderId, setSelectedLeaderId] = useState<string | null>(() => {
    const params = new URLSearchParams(window.location.search);
    return tabFromLocation() === 'leaders' ? params.get('leader') : null;
  });
  const [chatLeaderId, setChatLeaderId] = useState<string | null>(null);
  const [chatPromptDraft, setChatPromptDraft] = useState<{ leaderId: string; text: string; key: number } | null>(null);
  const [ragInitialQuery, setRagInitialQuery] = useState<{ text: string; key: number } | null>(null);
  const [commandOpen, setCommandOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const prefetchedTabs = useRef(new Set<NavTab>());

  const prefetchTab = useCallback((tab: NavTab) => {
    const prefetch = tabPrefetch[tab];
    if (!prefetch || prefetchedTabs.current.has(tab)) return;
    prefetchedTabs.current.add(tab);
    // Speculative loads must not surface errors before the user opens a view.
    void prefetch.chunk().catch(() => prefetchedTabs.current.delete(tab));
    if (prefetch.url) void apiGet(prefetch.url).catch(() => {});
  }, []);

  const evidenceRequest = useRef(0);
  const evidenceTrigger = useRef<HTMLElement | null>(null);
  const [evidenceVp, setEvidenceVp] = useState<ViewpointRecord | null>(null);
  const [evidenceList, setEvidenceList] = useState<ViewpointRecord[]>([]);
  const [evidenceErrorId, setEvidenceErrorId] = useState<string | null>(null);

  const syncViewpointParam = useCallback((viewpointId: string | null) => {
    const url = new URL(window.location.href);
    if (viewpointId) url.searchParams.set('viewpoint', viewpointId);
    else url.searchParams.delete('viewpoint');
    if (url.href !== window.location.href) {
      window.history.replaceState(null, '', url);
    }
  }, []);

  const selectEvidence = useCallback((viewpoint: ViewpointRecord | null, list?: ViewpointRecord[]) => {
    evidenceRequest.current += 1;
    evidenceTrigger.current = null;
    setEvidenceErrorId(null);
    setEvidenceVp(viewpoint);
    if (viewpoint) {
      if (list) setEvidenceList(list);
      syncViewpointParam(viewpoint.id);
    } else {
      setEvidenceList([]);
      syncViewpointParam(null);
    }
  }, [syncViewpointParam]);

  const closeEvidence = () => {
    const trigger = evidenceTrigger.current;
    selectEvidence(null);
    const change = evidenceRequest.current;
    if (trigger) window.requestAnimationFrame(() => {
      if (change === evidenceRequest.current && trigger.isConnected && trigger.getClientRects().length) {
        trigger.focus({ preventScroll: true });
      }
    });
  };

  const closeBriefing = () => {
    setBriefingOpen(false);
    selectEvidence(null);
  };

  const applyTab = useCallback((tab: NavTab) => {
    if (tab === tabRef.current) return;
    if (tabRef.current === 'pulse') {
      pulseScroll.current = window.scrollY;
      setBriefingOpen(false);
    }
    tabRef.current = tab;
    selectEvidence(null);
    if (tab === 'pulse') setVisitedPulse(true);
    if (tab === 'topics') setVisitedTopics(true);
    setActiveTab(tab);
  }, [selectEvidence]);

  const navigateTab = useCallback((tab: NavTab) => {
    const url = new URL(window.location.href);
    if (tab === 'pulse') url.searchParams.delete('tab');
    else url.searchParams.set('tab', tab);
    if (tab !== 'leaders') url.searchParams.delete('leader');
    if (url.href !== window.location.href) window.history.pushState(null, '', url);
    applyTab(tab);
    setMobileMenuOpen(false);
  }, [applyTab]);

  useEffect(() => {
    const onGlobalKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setCommandOpen((open) => !open);
      }
    };
    window.addEventListener('keydown', onGlobalKeyDown);
    return () => window.removeEventListener('keydown', onGlobalKeyDown);
  }, []);

  useEffect(() => {
    const scrollRestoration = window.history.scrollRestoration;
    window.history.scrollRestoration = 'manual';
    const onPopState = () => {
      const nextTab = tabFromLocation();
      const params = new URLSearchParams(window.location.search);
      applyTab(nextTab);
      setSelectedLeaderId(nextTab === 'leaders' ? params.get('leader') : null);
      setMobileMenuOpen(false);
    };
    window.addEventListener('popstate', onPopState);
    return () => {
      window.history.scrollRestoration = scrollRestoration;
      window.removeEventListener('popstate', onPopState);
      evidenceRequest.current += 1;
    };
  }, [applyTab]);

  useLayoutEffect(() => {
    window.scrollTo({ top: activeTab === 'pulse' ? pulseScroll.current : 0, behavior: 'instant' });
  }, [activeTab]);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const desktop = window.matchMedia('(min-width: 64rem)');
    const closeOnDesktop = () => { if (desktop.matches) setMobileMenuOpen(false); };
    closeOnDesktop();
    desktop.addEventListener('change', closeOnDesktop);
    return () => desktop.removeEventListener('change', closeOnDesktop);
  }, [mobileMenuOpen]);

  useEffect(() => {
    if (initialPendingChatLeaderId) {
      setChatLeaderId(initialPendingChatLeaderId);
      navigateTab('chat');
      onClearPendingChatLeader();
    }
  }, [initialPendingChatLeaderId, navigateTab, onClearPendingChatLeader]);

  // Global Research Data (seeded from client cache when available)
  const [leaders, setLeaders] = useState<LeaderRecord[]>(
    () => getCachedApiGet<{ leaders: LeaderRecord[] }>('/api/leaders', 120_000)?.leaders ?? []
  );
  const [notebookViewpoints, setNotebookViewpoints] = useState<ViewpointRecord[]>(
    () => getCachedApiGet<{ viewpoints: ViewpointRecord[] }>('/api/viewpoints')?.viewpoints ?? []
  );
  const [refreshTick, setRefreshTick] = useState(0);

  // Global Dual PK Modal
  const [pkOpen, setPkOpen] = useState(false);
  const [pkLeaderA, setPkLeaderA] = useState<string | undefined>(undefined);
  const [pkLeaderB, setPkLeaderB] = useState<string | undefined>(undefined);
  const [pkDomain, setPkDomain] = useState<string>('all');

  const loadCoreData = useCallback(async () => {
    try {
      const { leaders: rows } = await apiGet<{ leaders: LeaderRecord[] }>('/api/leaders', {
        ttlMs: 120_000,
      });
      setLeaders(rows);
    } catch (err) {
      console.error('Failed to bootstrap research data:', err);
    }
  }, []);

  useEffect(() => {
    void loadCoreData();
  }, [loadCoreData, refreshTick]);

  const hasNotebookTracking = notebooks.some((n) => Boolean(n.tracking));

  useEffect(() => {
    if (activeTab !== 'notebooks' || !hasNotebookTracking) return;
    let active = true;
    const cached = getCachedApiGet<{ viewpoints: ViewpointRecord[] }>('/api/viewpoints');
    if (cached) {
      setNotebookViewpoints(cached.viewpoints);
      return;
    }
    apiGet<{ viewpoints: ViewpointRecord[] }>('/api/viewpoints')
      .then(({ viewpoints }) => {
        if (active) setNotebookViewpoints(viewpoints);
      })
      .catch(console.error);
    return () => {
      active = false;
    };
  }, [activeTab, hasNotebookTracking]);

  const openEvidenceById = async (id: string, trigger: HTMLElement | null = evidenceTrigger.current) => {
    const canApply = () => !trigger || (trigger.isConnected && trigger.getClientRects().length > 0);
    if (!canApply()) {
      setEvidenceErrorId(null);
      return;
    }
    evidenceTrigger.current = trigger;
    const request = ++evidenceRequest.current;
    setEvidenceErrorId(null);
    try {
      const { viewpoint } = await apiGet<{ viewpoint: ViewpointRecord }>(
        `/api/viewpoints/${encodeURIComponent(id)}`
      );
      if (request === evidenceRequest.current && canApply()) {
        setEvidenceVp(viewpoint);
        setEvidenceList([]);
        syncViewpointParam(viewpoint.id);
      }
    } catch {
      if (request === evidenceRequest.current && canApply()) setEvidenceErrorId(id);
    }
  };

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const vpParam = params.get('viewpoint');
    if (vpParam) {
      void openEvidenceById(vpParam, null);
    }
    const pkParam = params.get('pk');
    if (pkParam) {
      const [a, b] = pkParam.split(',').map((s) => s.trim());
      if (a && b) {
        setPkLeaderA(a);
        setPkLeaderB(b);
        setPkDomain(params.get('domain') || 'all');
        setPkOpen(true);
      }
    }
  }, []);

  const handleOpenLeader = (leaderId: string) => {
    setSelectedLeaderId(leaderId);
    const url = new URL(window.location.href);
    url.searchParams.set('tab', 'leaders');
    url.searchParams.set('leader', leaderId);
    if (url.href !== window.location.href) window.history.pushState(null, '', url);
    applyTab('leaders');
    setMobileMenuOpen(false);
  };

  const handleOpenChatWithLeader = (leaderId: string, initialPrompt?: string) => {
    setChatLeaderId(leaderId);
    if (initialPrompt?.trim()) {
      setChatPromptDraft({ leaderId, text: initialPrompt.trim(), key: Date.now() });
    }
    navigateTab('chat');
  };

  const handleAskRag = (question: string) => {
    setRagInitialQuery({ text: question, key: Date.now() });
    navigateTab('rag');
  };

  const syncPkParams = useCallback((leaderAId?: string, leaderBId?: string, domainTag = 'all') => {
    const url = new URL(window.location.href);
    if (leaderAId && leaderBId) {
      url.searchParams.set('pk', `${leaderAId},${leaderBId}`);
      if (domainTag && domainTag !== 'all') url.searchParams.set('domain', domainTag);
      else url.searchParams.delete('domain');
    } else {
      url.searchParams.delete('pk');
      url.searchParams.delete('domain');
    }
    if (url.href !== window.location.href) window.history.replaceState(null, '', url);
  }, []);

  const handleStartPk = (leaderAId?: string, domainTag = 'all') => {
    setPkLeaderA(leaderAId);
    setPkLeaderB(undefined);
    setPkDomain(domainTag);
    syncPkParams(undefined, undefined);
    setPkOpen(true);
  };

  const handleStartPkPair = (leaderAId: string, leaderBId: string, domainTag = 'all') => {
    setPkLeaderA(leaderAId);
    setPkLeaderB(leaderBId);
    setPkDomain(domainTag);
    syncPkParams(leaderAId, leaderBId, domainTag);
    setPkOpen(true);
  };

  const handleClosePk = () => {
    setPkOpen(false);
    syncPkParams(undefined, undefined);
  };

  const activeNavItem = NAV_ITEMS.find((i) => i.id === activeTab) ?? NAV_ITEMS[0];
  const currentTabLabel = lang === 'en' ? activeNavItem.labelEn : activeNavItem.labelZh;
  const activeLeaderName =
    activeTab === 'leaders' && selectedLeaderId
      ? leaders.find((l) => l.id === selectedLeaderId)?.name
      : activeTab === 'chat' && chatLeaderId
        ? leaders.find((l) => l.id === chatLeaderId)?.name
        : null;

  // Alerts must remain actionable in the top layer when the briefing is modal.
  const workspaceNotices = (watchlistError || evidenceErrorId) ? (
    <>
      {watchlistError && (
        <div role="alert" className="p-3 rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-slate-900 shadow-md text-xs text-red-800 dark:text-red-200">
          <p>{watchlistError}</p>
          {!watchlistLoaded
            ? <button type="button" className="mt-2 font-semibold underline" onClick={() => void refreshWorkspace().catch(() => {})}>{t('重试加载', 'Retry loading')}</button>
            : <button type="button" className="mt-2 underline" onClick={dismissWatchlistError}>{t('关闭提示', 'Dismiss')}</button>}
        </div>
      )}
      {evidenceErrorId && (
        <div role="alert" className="p-3 rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-slate-900 shadow-md text-xs text-red-800 dark:text-red-200">
          <p>{t('无法打开原声溯源。请检查网络后重试。', 'Could not open the source evidence. Check your connection and try again.')}</p>
          <button type="button" className="mt-2 mr-3 font-semibold underline" onClick={() => void openEvidenceById(evidenceErrorId)}>{t('重试', 'Retry')}</button>
          <button type="button" className="mt-2 underline" onClick={() => setEvidenceErrorId(null)}>{t('关闭提示', 'Dismiss')}</button>
        </div>
      )}
    </>
  ) : null;

  const sidebarContent = (mobile: boolean) => (
    <div className="h-full flex flex-col bg-[#F7F8FA] dark:bg-[#0D1016] border-r border-slate-200 dark:border-slate-800/90">
      <div className="flex shrink-0 items-center justify-between px-6 pt-5 pb-6">
        <button
          onClick={() => {
            navigateTab('pulse');
            setSelectedLeaderId(null);
          }}
          className="text-base font-bold tracking-tight text-slate-900 dark:text-slate-50 whitespace-nowrap shrink-0"
        >
          {t('听大佬的话', 'Voice of Leaders')}
        </button>
        {mobile && <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          className="p-1.5 rounded text-slate-500 hover:text-slate-900 dark:hover:text-slate-100"
          aria-label={t('关闭侧边栏', 'Close sidebar')}
        >
          <X className="w-4 h-4" />
        </button>}
      </div>
      <div className="min-h-0 flex-1 space-y-6 overflow-y-auto overscroll-contain px-4 pb-4">
        {/* Workspace Navigation (User-Facing Only — Admin Isolated at /admin) */}
        <nav className="space-y-4" aria-label={t('主工作台导航', 'Main workspace navigation')}>
          {NAV_GROUPS.map((group) => (
            <div key={group.groupZh} className="space-y-1">
              <p className="px-2.5 text-[10px] font-medium tracking-wider uppercase text-slate-400 dark:text-slate-500">
                {lang === 'en' ? group.groupEn : group.groupZh}
              </p>
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    aria-current={active ? 'page' : undefined}
                    onMouseEnter={() => prefetchTab(item.id)}
                    onFocus={() => prefetchTab(item.id)}
                    onClick={() => {
                      navigateTab(item.id);
                      if (item.id !== 'leaders') setSelectedLeaderId(null);
                    }}
                    className={`w-full flex items-center gap-2.5 px-2.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-white dark:bg-slate-800/90 text-slate-900 dark:text-slate-50 shadow-2xs border border-slate-200/80 dark:border-slate-700/80'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-200/50 dark:hover:bg-slate-800/50 border border-transparent'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{lang === 'en' ? item.labelEn : item.labelZh}</span>
                  </button>
                );
              })}
            </div>
          ))}
        </nav>

        {/* Secondary Tool: Dual PK Trigger */}
        <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-2">
          <button
            onClick={() => {
              handleStartPk();
              setMobileMenuOpen(false);
            }}
            className="w-full flex items-center gap-2.5 px-2.5 py-2 text-xs font-medium rounded-md text-slate-700 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800/60 transition-colors whitespace-nowrap"
          >
            <Scale className="w-4 h-4 shrink-0" />
            <span>{t('发起双人 PK 对比', 'Compare Two Leaders')}</span>
          </button>
        </div>
      </div>

      {/* Bottom Controls: Language Switch + Theme Toggle + Phone/Google Auth */}
      <div className="shrink-0 p-4 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
        <div className="grid grid-cols-2 gap-1.5">
          <button
            onClick={toggleLang}
            className="flex items-center justify-center gap-1.5 px-2 py-2 text-xs font-medium rounded-md text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-200/50 dark:hover:bg-slate-800/60 transition-colors whitespace-nowrap"
          >
            <Globe className="w-3.5 h-3.5 shrink-0" />
            <span>{lang === 'zh' ? 'English' : '中文'}</span>
          </button>
          <button
            onClick={onToggleDarkMode}
            className="flex items-center justify-center gap-1.5 px-2 py-2 text-xs font-medium rounded-md text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-200/50 dark:hover:bg-slate-800/60 transition-colors whitespace-nowrap"
          >
            {darkMode ? <Sun className="w-3.5 h-3.5 shrink-0" /> : <Moon className="w-3.5 h-3.5 shrink-0" />}
            <span>{darkMode ? t('浅色', 'Light') : t('暗黑', 'Dark')}</span>
          </button>
        </div>

        {user ? (
          <div className="px-2.5 py-2 rounded-md bg-white dark:bg-[#131720] border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-xs font-medium text-slate-900 dark:text-slate-100 truncate">
                {user.displayName || t('研究员账号', 'Researcher')}
              </p>
              <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400 truncate">
                {user.phone || user.email}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                if (mobile) setMobileMenuOpen(false);
                void signOutUser();
              }}
              className="p-1.5 rounded text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 shrink-0"
              title={t('退出登录', 'Sign out')}
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => {
              // Return focus to the menu trigger before opening the sign-in dialog.
              if (mobile) setMobileMenuOpen(false);
              openAuthModal();
            }}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium rounded-md bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 hover:opacity-90 transition-opacity whitespace-nowrap"
          >
            <LogIn className="w-3.5 h-3.5" />
            <span>{t('登录 / 手机号注册', 'Sign In / Register')}</span>
          </button>
        )}

        {authError && (
          <p className="text-[11px] text-red-600 dark:text-red-400 px-1">{authError}</p>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#FAFAFA] dark:bg-[#0B0D11] text-slate-900 dark:text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-60 shrink-0 sticky top-0 h-screen">
        {sidebarContent(false)}
      </aside>

      {/* Modal nav makes the workspace behind it inert. */}
      {mobileMenuOpen && (
        <WorkspaceDialog label={t('工作台菜单', 'Workspace menu')} className="justify-start overflow-hidden overscroll-none" onClose={() => setMobileMenuOpen(false)}>
          <div className="h-full max-h-dvh w-64 max-w-full">
            {sidebarContent(true)}
          </div>
        </WorkspaceDialog>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Contextual 3-Zone Top Bar */}
        <header className="h-14 px-4 sm:px-8 border-b border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-[#0E1117]/90 backdrop-blur-xs sticky top-0 z-20 flex items-center justify-between gap-2 sm:gap-6">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={event => {
                event.currentTarget.focus({ preventScroll: true });
                setMobileMenuOpen(true);
              }}
              className="lg:hidden min-h-10 min-w-10 inline-flex items-center justify-center -ml-2 rounded-md text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label={t('打开菜单', 'Open menu')}
              aria-haspopup="dialog"
              aria-expanded={mobileMenuOpen}
            >
              <Menu className="w-4 h-4" />
            </button>

            <div className="hidden lg:flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 min-w-0">
              <span className="font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap">
                {currentTabLabel}
              </span>
              {activeLeaderName && (
                <>
                  <span aria-hidden="true">/</span>
                  <span className="truncate text-slate-700 dark:text-slate-300">
                    {activeLeaderName}
                  </span>
                </>
              )}
            </div>
          </div>

          <nav aria-label={t('移动端主导航', 'Mobile workspace navigation')} className="mr-auto flex items-center gap-1 lg:hidden">
            {(['pulse', 'topics'] as const).map(tab => (
              <button key={tab} type="button" aria-current={activeTab === tab ? 'page' : undefined}
                onClick={() => { navigateTab(tab); setSelectedLeaderId(null); }}
                className="min-h-10 whitespace-nowrap rounded-md px-2.5 text-sm font-medium text-slate-600 aria-[current=page]:bg-slate-100 aria-[current=page]:text-slate-900 focus-visible:outline-2 focus-visible:outline-blue-600 dark:text-slate-300 dark:aria-[current=page]:bg-slate-800 dark:aria-[current=page]:text-white">
                {tab === 'pulse' ? t('异动流', 'Pulse') : t('话题追踪', 'Topic Watch')}
              </button>
            ))}
          </nav>

          <div className="hidden lg:flex items-center gap-2 text-xs font-mono tabular-nums text-slate-400 dark:text-slate-500 whitespace-nowrap">
            <span>
              {leaders.length} {t('位大佬', 'Leaders')}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {leaders.reduce((total, leader) => total + (leader.viewpointCount ?? 0), 0)} {t('条原子观点', 'Viewpoints')}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setCommandOpen(true)}
              aria-label={t('快捷搜索与跳转', 'Quick search and jump')}
              className="inline-flex items-center gap-1.5 min-h-9 px-2 sm:px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
            >
              <Search className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">{t('快捷跳转', 'Jump')}</span>
              <kbd className="hidden md:inline-flex items-center px-1 py-0.5 text-[10px] font-mono leading-none text-slate-400 bg-slate-100 dark:bg-slate-800 rounded">
                ⌘K
              </kbd>
            </button>
            <button
              type="button"
              onClick={() => handleStartPk()}
              aria-label={t('双人 PK 对比', 'Dual PK')}
              className="lg:hidden inline-flex items-center justify-center min-h-9 min-w-9 rounded-md border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
            >
              <Scale className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
            <button
              onClick={toggleLang}
              className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
              aria-label={t('切换中英文', 'Switch language')}
            >
              <Globe className="w-3.5 h-3.5" />
              <span>{lang === 'zh' ? 'EN' : '中文'}</span>
            </button>
            <button
              onClick={() => handleStartPk()}
              className="hidden lg:inline-flex px-3.5 py-1.5 text-xs font-medium rounded-md bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
            >
              {t('双人 PK 对比', 'Dual PK')}
            </button>
          </div>
        </header>

        {/* Active View Viewport */}
        <main className="flex-1 w-full max-w-[1280px] mx-auto px-4 sm:px-8 py-6 sm:py-8">
          {visitedPulse && (
            <div hidden={activeTab !== 'pulse'}>
              <PulseFeedView
                active={activeTab === 'pulse'}
                refreshVersion={refreshTick}
                leaders={leaders}
                briefingOpen={briefingOpen}
                briefingNotices={briefingOpen ? workspaceNotices : null}
                onOpenBriefing={() => setBriefingOpen(true)}
                onCloseBriefing={closeBriefing}
                onOpenEvidenceById={openEvidenceById}
                onSelectEvidence={selectEvidence}
                onOpenLeader={handleOpenLeader}
                onOpenCredibility={() => navigateTab('credibility')}
                onOpenForecastTimeline={() => navigateTab('matrix')}
                onChatWithLeader={handleOpenChatWithLeader}
                onStartPk={(leaderId, domainTag) => handleStartPk(leaderId, domainTag)}
                onStartPkPair={handleStartPkPair}
              />
            </div>
          )}

          {visitedTopics && (
            <LazyContent hideFallback={activeTab !== 'topics'}>
              <TopicWatchView active={activeTab === 'topics'} />
            </LazyContent>
          )}

          <LazyContent key={activeTab}>
            {activeTab === 'matrix' && (
              <HorizonMatrixView
                key={`matrix-${refreshTick}`}
                leaders={leaders}
                onSelectEvidence={selectEvidence}
                onOpenLeader={handleOpenLeader}
                onStartPkPair={handleStartPkPair}
              />
            )}

            {activeTab === 'credibility' && (
              <CredibilityLeaderboardView
                key={`credibility-${refreshTick}`}
                onSelectEvidence={selectEvidence}
                onOpenLeader={handleOpenLeader}
              />
            )}

            {activeTab === 'bridge' && (
              <PaperProductBridgeView
                key={`bridge-${refreshTick}`}
                onSelectEvidence={selectEvidence}
                onOpenLeader={handleOpenLeader}
                onStartPkPair={handleStartPkPair}
              />
            )}

            {activeTab === 'leaders' && (
              <LeaderProfileView
                leaders={leaders}
                selectedLeaderId={selectedLeaderId}
                onSelectLeader={setSelectedLeaderId}
                onSelectEvidence={selectEvidence}
                onStartPk={(leaderId, domainTag) => handleStartPk(leaderId, domainTag)}
                onChatWithLeader={handleOpenChatWithLeader}
              />
            )}

            {activeTab === 'chat' && (
              <LeaderChatView
                leaders={leaders}
                initialLeaderId={chatLeaderId}
                initialPromptDraft={chatPromptDraft}
                onSelectEvidence={selectEvidence}
                onOpenLeader={handleOpenLeader}
              />
            )}

            {activeTab === 'notebooks' && (
              <ThesisNotebookView
                viewpoints={notebookViewpoints}
                leaders={leaders}
                onSelectEvidence={selectEvidence}
                onOpenLeader={handleOpenLeader}
              />
            )}

            {activeTab === 'rag' && (
              <RagSearchView
                initialQuery={ragInitialQuery}
                onSelectEvidence={selectEvidence}
                onOpenLeader={handleOpenLeader}
              />
            )}
          </LazyContent>
        </main>
      </div>

      {!briefingOpen && workspaceNotices && (
        <div className="fixed top-16 right-4 left-4 sm:left-auto sm:max-w-sm z-30 space-y-2">
          {workspaceNotices}
        </div>
      )}

      <BackToTopButton label={t('回到顶部', 'Back to top')} shortLabel={t('顶部', 'Top')} />

      {/* Dialog chunks are not loaded until the corresponding action opens them. */}
      {(() => {
        const evidenceIndex = evidenceVp ? evidenceList.findIndex((v) => v.id === evidenceVp.id) : -1;
        const canStep = evidenceIndex >= 0 && evidenceList.length > 1;
        return (
          <LazyDialog open={Boolean(evidenceVp)} onClose={closeEvidence}>
            <EvidenceDrawer
              viewpoint={evidenceVp}
              onClose={closeEvidence}
              onOpenLeader={handleOpenLeader}
              onStartPk={(leaderId, domainTag) => handleStartPk(leaderId, domainTag)}
              onChatWithLeader={handleOpenChatWithLeader}
              onPrev={canStep && evidenceIndex > 0 ? () => selectEvidence(evidenceList[evidenceIndex - 1], evidenceList) : undefined}
              onNext={canStep && evidenceIndex < evidenceList.length - 1 ? () => selectEvidence(evidenceList[evidenceIndex + 1], evidenceList) : undefined}
              positionLabel={canStep ? `${evidenceIndex + 1} / ${evidenceList.length}` : undefined}
              onViewpointUpdated={(updated) => {
                setEvidenceVp(previous => previous?.id === updated.id ? updated : previous);
                setEvidenceList(prev => prev.map((v) => (v.id === updated.id ? updated : v)));
                setNotebookViewpoints((prev) => prev.map((v) => (v.id === updated.id ? updated : v)));
                invalidateApiCache();
                setRefreshTick((tick) => tick + 1);
              }}
            />
          </LazyDialog>
        );
      })()}

      <LazyDialog open={pkOpen} onClose={handleClosePk}>
        <PkModal
          open={pkOpen}
          leaders={leaders}
          initialLeaderAId={pkLeaderA}
          initialLeaderBId={pkLeaderB}
          initialDomain={pkDomain}
          onClose={handleClosePk}
          onSelectEvidence={selectEvidence}
          onSelectionChange={syncPkParams}
        />
      </LazyDialog>

      <LazyDialog open={commandOpen} onClose={() => setCommandOpen(false)}>
        <CommandPaletteModal
          open={commandOpen}
          leaders={leaders}
          onClose={() => setCommandOpen(false)}
          onOpenLeader={handleOpenLeader}
          onNavigateTab={(tab) => navigateTab(tab)}
          onAskRag={handleAskRag}
          onOpenPk={() => handleStartPk()}
          onOpenBriefing={() => {
            navigateTab('pulse');
            setBriefingOpen(true);
          }}
        />
      </LazyDialog>

      <LazyDialog open={authModalOpen} onClose={closeAuthModal}>
        <AuthModal />
      </LazyDialog>

      <LazyDialog open={Boolean(saveDraft)} onClose={closeSaveToNotebook}>
        <SaveToNotebookModal />
      </LazyDialog>
    </div>
  );
}

export default function App() {
  return (
    <LanguageProvider>
      <AuthProvider>
        <ResearchWorkspaceProvider>
          <RootRouter />
        </ResearchWorkspaceProvider>
      </AuthProvider>
    </LanguageProvider>
  );
}
