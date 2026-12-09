import React, { Suspense, lazy, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  Activity,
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

const loadHorizonMatrix = () => import('./components/HorizonMatrixView.tsx');
const loadCredibilityLeaderboard = () => import('./components/CredibilityLeaderboardView.tsx');
const loadPaperProductBridge = () => import('./components/PaperProductBridgeView.tsx');
const loadLeaderProfile = () => import('./components/LeaderProfileView.tsx');
const loadLeaderChat = () => import('./components/LeaderChatView.tsx');
const loadThesisNotebook = () => import('./components/ThesisNotebookView.tsx');
const loadRagSearch = () => import('./components/RagSearchView.tsx');
const loadAdminPortal = () => import('./components/AdminPortalShell.tsx');
const loadPkModal = () => import('./components/PkModal.tsx');
const loadEvidenceDrawer = () => import('./components/EvidenceDrawer.tsx');
const loadAuthModal = () => import('./components/AuthModal.tsx');
const loadSaveToNotebookModal = () => import('./components/SaveToNotebookModal.tsx');

const HorizonMatrixView = lazy(() => loadHorizonMatrix().then((m) => ({ default: m.HorizonMatrixView })));
const CredibilityLeaderboardView = lazy(() =>
  loadCredibilityLeaderboard().then((m) => ({ default: m.CredibilityLeaderboardView }))
);
const PaperProductBridgeView = lazy(() =>
  loadPaperProductBridge().then((m) => ({ default: m.PaperProductBridgeView }))
);
const LeaderProfileView = lazy(() => loadLeaderProfile().then((m) => ({ default: m.LeaderProfileView })));
const LeaderChatView = lazy(() => loadLeaderChat().then((m) => ({ default: m.LeaderChatView })));
const ThesisNotebookView = lazy(() => loadThesisNotebook().then((m) => ({ default: m.ThesisNotebookView })));
const RagSearchView = lazy(() => loadRagSearch().then((m) => ({ default: m.RagSearchView })));
const AdminPortalShell = lazy(() => loadAdminPortal().then((m) => ({ default: m.AdminPortalShell })));
const PkModal = lazy(() => loadPkModal().then((m) => ({ default: m.PkModal })));
const EvidenceDrawer = lazy(() => loadEvidenceDrawer().then((m) => ({ default: m.EvidenceDrawer })));
const AuthModal = lazy(() => loadAuthModal().then((m) => ({ default: m.AuthModal })));
const SaveToNotebookModal = lazy(() =>
  loadSaveToNotebookModal().then((m) => ({ default: m.SaveToNotebookModal }))
);

function ViewChunkFallback() {
  return (
    <div className="space-y-4 py-6 animate-pulse">
      <div className="h-6 w-48 rounded bg-slate-200 dark:bg-slate-800" />
      <div className="h-24 w-full rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800" />
      <div className="h-48 w-full rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800" />
    </div>
  );
}

type NavTab = 'pulse' | 'matrix' | 'credibility' | 'bridge' | 'leaders' | 'chat' | 'notebooks' | 'rag';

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
      <Suspense fallback={<div className="p-8"><ViewChunkFallback /></div>}>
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
      </Suspense>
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

function WorkspaceShell({
  darkMode,
  onToggleDarkMode,
  initialPendingChatLeaderId,
  onClearPendingChatLeader,
}: WorkspaceShellProps) {
  const { user, authModalOpen, openAuthModal, signOutUser, authError } = useAuth();
  const { lang, toggleLang, t } = useLanguage();
  const { notebooks, saveDraft, watchlistLoaded, watchlistError, dismissWatchlistError, refreshWorkspace } =
    useResearchWorkspace();
  const [activeTab, setActiveTab] = useState<NavTab>(tabFromLocation);
  const tabRef = useRef(activeTab);
  const [visitedPulse, setVisitedPulse] = useState(activeTab === 'pulse');
  const pulseScroll = useRef(0);
  const [selectedLeaderId, setSelectedLeaderId] = useState<string | null>(null);
  const [chatLeaderId, setChatLeaderId] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showBackToTop, setShowBackToTop] = useState(false);
  const prefetchedTabs = useRef(new Set<NavTab>());

  const prefetchTab = useCallback((tab: NavTab) => {
    if (prefetchedTabs.current.has(tab)) return;
    prefetchedTabs.current.add(tab);
    switch (tab) {
      case 'matrix':
        void loadHorizonMatrix();
        void apiGet('/api/horizon-matrix?horizon=3y', { ttlMs: 120_000 }).catch(() => {});
        break;
      case 'credibility':
        void loadCredibilityLeaderboard();
        void apiGet('/api/leaderboard/credibility', { ttlMs: 120_000 }).catch(() => {});
        break;
      case 'bridge':
        void loadPaperProductBridge();
        void apiGet('/api/paper-product-bridges', { ttlMs: 120_000 }).catch(() => {});
        break;
      case 'leaders':
        void loadLeaderProfile();
        break;
      case 'chat':
        void loadLeaderChat();
        break;
      case 'notebooks':
        void loadThesisNotebook();
        break;
      case 'rag':
        void loadRagSearch();
        break;
      default:
        break;
    }
  }, []);

  const evidenceRequest = useRef(0);
  const evidenceTrigger = useRef<HTMLElement | null>(null);
  const [evidenceVp, setEvidenceVp] = useState<ViewpointRecord | null>(null);
  const [evidenceErrorId, setEvidenceErrorId] = useState<string | null>(null);
  const selectEvidence = useCallback((viewpoint: ViewpointRecord | null) => {
    evidenceRequest.current += 1;
    evidenceTrigger.current = null;
    setEvidenceErrorId(null);
    setEvidenceVp(viewpoint);
  }, []);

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

  const applyTab = useCallback((tab: NavTab) => {
    if (tab === tabRef.current) return;
    if (tabRef.current === 'pulse') pulseScroll.current = window.scrollY;
    tabRef.current = tab;
    selectEvidence(null);
    if (tab === 'pulse') setVisitedPulse(true);
    setActiveTab(tab);
  }, [selectEvidence]);

  const navigateTab = useCallback((tab: NavTab) => {
    const url = new URL(window.location.href);
    if (tab === 'pulse') url.searchParams.delete('tab');
    else url.searchParams.set('tab', tab);
    if (url.href !== window.location.href) window.history.pushState(null, '', url);
    applyTab(tab);
    setMobileMenuOpen(false);
  }, [applyTab]);

  useEffect(() => {
    const scrollRestoration = window.history.scrollRestoration;
    window.history.scrollRestoration = 'manual';
    const onPopState = () => {
      applyTab(tabFromLocation());
      setSelectedLeaderId(null);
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
    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(() => {
        setShowBackToTop(window.scrollY > 640);
        ticking = false;
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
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

  const openEvidenceById = async (id: string, trigger = evidenceTrigger.current) => {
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
      if (request === evidenceRequest.current && canApply()) setEvidenceVp(viewpoint);
    } catch {
      if (request === evidenceRequest.current && canApply()) setEvidenceErrorId(id);
    }
  };

  const handleOpenLeader = (leaderId: string) => {
    setSelectedLeaderId(leaderId);
    navigateTab('leaders');
  };

  const handleOpenChatWithLeader = (leaderId: string) => {
    setChatLeaderId(leaderId);
    navigateTab('chat');
  };

  const handleStartPk = (leaderAId?: string, domainTag = 'all') => {
    setPkLeaderA(leaderAId);
    setPkLeaderB(undefined);
    setPkDomain(domainTag);
    setPkOpen(true);
  };

  const handleStartPkPair = (leaderAId: string, leaderBId: string, domainTag = 'all') => {
    setPkLeaderA(leaderAId);
    setPkLeaderB(leaderBId);
    setPkDomain(domainTag);
    setPkOpen(true);
  };

  const activeNavItem = NAV_ITEMS.find((i) => i.id === activeTab) ?? NAV_ITEMS[0];
  const currentTabLabel = lang === 'en' ? activeNavItem.labelEn : activeNavItem.labelZh;
  const activeLeaderName =
    activeTab === 'leaders' && selectedLeaderId
      ? leaders.find((l) => l.id === selectedLeaderId)?.name
      : activeTab === 'chat' && chatLeaderId
        ? leaders.find((l) => l.id === chatLeaderId)?.name
        : null;

  const sidebarContent = (
    <div className="h-full flex flex-col justify-between bg-[#F7F8FA] dark:bg-[#0D1016] border-r border-slate-200 dark:border-slate-800/90">
      <div className="p-4 space-y-6">
        {/* Single-line Brand Wordmark */}
        <div className="flex items-center justify-between px-2 pt-1">
          <button
            onClick={() => {
              navigateTab('pulse');
              setSelectedLeaderId(null);
            }}
            className="text-base font-bold tracking-tight text-slate-900 dark:text-slate-50 whitespace-nowrap shrink-0"
          >
            {t('听大佬的话', 'Voice of Leaders')}
          </button>
          <button
            onClick={() => setMobileMenuOpen(false)}
            className="lg:hidden p-1.5 rounded text-slate-500 hover:text-slate-900 dark:hover:text-slate-100"
            aria-label={t('关闭侧边栏', 'Close sidebar')}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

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
      <div className="p-4 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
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
              onClick={() => void signOutUser()}
              className="p-1.5 rounded text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 shrink-0"
              title={t('退出登录', 'Sign out')}
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : (
          <button
            onClick={openAuthModal}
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
        {sidebarContent}
      </aside>

      {/* Mobile Drawer Sidebar */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 lg:hidden bg-slate-950/40"
          onClick={() => setMobileMenuOpen(false)}
        >
          <div
            className="w-64 h-full"
            onClick={(e) => e.stopPropagation()}
          >
            {sidebarContent}
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Contextual 3-Zone Top Bar */}
        <header className="h-14 px-4 sm:px-8 border-b border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-[#0E1117]/90 backdrop-blur-xs sticky top-0 z-20 flex items-center justify-between gap-6">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-1.5 -ml-1.5 rounded-md text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label={t('打开菜单', 'Open menu')}
            >
              <Menu className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 min-w-0">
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

          <div className="hidden md:flex items-center gap-2 text-xs font-mono tabular-nums text-slate-400 dark:text-slate-500 whitespace-nowrap">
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
              onClick={toggleLang}
              className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
              aria-label={t('切换中英文', 'Switch language')}
            >
              <Globe className="w-3.5 h-3.5" />
              <span>{lang === 'zh' ? 'EN' : '中文'}</span>
            </button>
            <button
              onClick={() => handleStartPk()}
              className="px-3.5 py-1.5 text-xs font-medium rounded-md bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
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
                onOpenEvidenceById={openEvidenceById}
                onSelectEvidence={selectEvidence}
                onOpenLeader={handleOpenLeader}
                onOpenForecastTimeline={() => navigateTab('matrix')}
                onStartPk={(leaderId, domainTag) => handleStartPk(leaderId, domainTag)}
                onStartPkPair={handleStartPkPair}
              />
            </div>
          )}

          <Suspense fallback={<ViewChunkFallback />}>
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
                onSelectEvidence={selectEvidence}
                onOpenLeader={handleOpenLeader}
              />
            )}
          </Suspense>
        </main>
      </div>

      {(watchlistError || evidenceErrorId) && (
        <div className="fixed top-16 right-4 left-4 sm:left-auto sm:max-w-sm z-30 space-y-2">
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
        </div>
      )}

      {/* Floating Back-to-Top Control */}
      {showBackToTop && (
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          aria-label={t('回到顶部', 'Back to top')}
          title={t('回到顶部', 'Back to top')}
          className="fixed bottom-6 right-6 z-20 inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-full bg-white/95 dark:bg-slate-900/95 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 shadow-md hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
        >
          <ArrowUp className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">{t('顶部', 'Top')}</span>
        </button>
      )}

      {/* Global Slide-Over Evidence Drawer (Lazy-Mounted on Demand) */}
      {evidenceVp && (
        <Suspense fallback={null}>
          <EvidenceDrawer
            viewpoint={evidenceVp}
            onClose={closeEvidence}
            onOpenLeader={handleOpenLeader}
            onStartPk={(leaderId, domainTag) => handleStartPk(leaderId, domainTag)}
            onChatWithLeader={handleOpenChatWithLeader}
            onViewpointUpdated={(updated) => {
              setEvidenceVp(previous => previous?.id === updated.id ? updated : previous);
              setNotebookViewpoints((prev) => prev.map((v) => (v.id === updated.id ? updated : v)));
              invalidateApiCache();
              setRefreshTick((tick) => tick + 1);
            }}
          />
        </Suspense>
      )}

      {/* Global Dual Leader PK Modal */}
      {pkOpen && (
        <Suspense fallback={null}>
          <PkModal
            open={pkOpen}
            leaders={leaders}
            initialLeaderAId={pkLeaderA}
            initialLeaderBId={pkLeaderB}
            initialDomain={pkDomain}
            onClose={() => setPkOpen(false)}
            onSelectEvidence={selectEvidence}
          />
        </Suspense>
      )}

      {/* Global Phone / Google Auth Modal (Lazy-Mounted on Demand) */}
      {authModalOpen && (
        <Suspense fallback={null}>
          <AuthModal />
        </Suspense>
      )}

      {/* Global Quick-Save to Thesis Notebook Modal (Lazy-Mounted on Demand) */}
      {saveDraft && (
        <Suspense fallback={null}>
          <SaveToNotebookModal />
        </Suspense>
      )}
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
