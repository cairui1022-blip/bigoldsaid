import { forecastTarget } from '../lib/forecastTimeline.ts';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  ArrowUpDown,
  BookmarkPlus,
  ChevronRight,
  ExternalLink,
  Scale,
  Search,
  X,
} from 'lucide-react';
import { apiGet, getCachedApiGet } from '../lib/api.ts';
import { BRIDGE_STAGES, DOMAIN_TAGS } from '../lib/constants.ts';
import { matchesLeaderQuery } from '../lib/leaderSearch.ts';
import { BRIDGE_STAGE_LABELS, formatDateShort } from '../lib/format.ts';
import type {
  BridgeStage,
  PaperProductBridgeRecord,
  ViewpointRecord,
} from '../types/research.ts';
import { LeaderAvatar } from './LeaderAvatar.tsx';
import { localizeDomain, useLanguage } from '../context/LanguageContext.tsx';
import { useResearchWorkspace } from '../context/ResearchWorkspaceContext.tsx';

interface PaperProductBridgeViewProps {
  onSelectEvidence: (vp: ViewpointRecord) => void;
  onOpenLeader: (leaderId: string) => void;
  onStartPkPair: (leaderAId: string, leaderBId: string, domainTag: string) => void;
}

const STAGE_TEXT_TONES: Record<BridgeStage, string> = {
  theoretical: 'text-indigo-700 dark:text-indigo-400',
  prototype: 'text-amber-700 dark:text-amber-400',
  early_capex: 'text-blue-700 dark:text-blue-400',
  mass_deployment: 'text-emerald-700 dark:text-emerald-400',
};

const STAGE_BAR_TONES: Record<BridgeStage, string> = {
  theoretical: 'bg-indigo-600 dark:bg-indigo-400',
  prototype: 'bg-amber-600 dark:bg-amber-400',
  early_capex: 'bg-blue-600 dark:bg-blue-400',
  mass_deployment: 'bg-emerald-600 dark:bg-emerald-400',
};

const BRIDGE_STAGE_LABELS_EN: Record<BridgeStage, string> = {
  theoretical: 'Theoretical Breakthrough',
  prototype: 'Lab Prototype',
  early_capex: 'Early CapEx',
  mass_deployment: 'Mass Deployment',
};

const BRIDGE_STAGE_SUBTITLES: Record<BridgeStage, { zh: string; en: string }> = {
  theoretical: { zh: '原理验证与算法新范式', en: 'Foundational theory & new paradigm' },
  prototype: { zh: '工程原型与基准突破', en: 'Working prototype & benchmark proof' },
  early_capex: { zh: '头部投入资本开支与试点', en: 'Initial CapEx & pilot deployment' },
  mass_deployment: { zh: '进入规模化商用与放量', en: 'Scaled commercial rollout' },
};

function splitThemeTitle(title: string): { breakthrough: string; outcome: string | null } {
  const parts = title.split(/\s*→\s*/);
  if (parts.length >= 2) {
    return {
      breakthrough: parts[0].trim(),
      outcome: parts.slice(1).join(' → ').trim(),
    };
  }
  return { breakthrough: title.trim(), outcome: null };
}

function stageStepIndex(stage: BridgeStage): number {
  const idx = BRIDGE_STAGES.indexOf(stage);
  return idx >= 0 ? idx : 0;
}

export function PaperProductBridgeView({
  onSelectEvidence,
  onOpenLeader,
  onStartPkPair,
}: PaperProductBridgeViewProps) {
  const { openSaveToNotebook } = useResearchWorkspace();
  const { lang, t } = useLanguage();

  const [section, setSection] = useState<'bridges' | 'papers'>('bridges');
  const [domainFilter, setDomainFilter] = useState<string>('all');
  const [stageFilter, setStageFilter] = useState<BridgeStage | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortOrder, setSortOrder] = useState<'lag_asc' | 'lag_desc'>('lag_asc');
  const [selectedBridgeId, setSelectedBridgeId] = useState<string | null>(null);

  const initialBridges = getCachedApiGet<{ bridges: PaperProductBridgeRecord[] }>('/api/paper-product-bridges');
  const [allBridges, setAllBridges] = useState<PaperProductBridgeRecord[]>(() => initialBridges?.bridges ?? []);
  const [loading, setLoading] = useState(() => !initialBridges);
  const [bridgesError, setBridgesError] = useState<string | null>(null);

  // Research papers library
  const initialPapersPage1 = getCachedApiGet<{ viewpoints: ViewpointRecord[]; total?: number }>(
    '/api/viewpoints?platform=paper&page=1&limit=100'
  );
  const [papers, setPapers] = useState<ViewpointRecord[]>(() => initialPapersPage1?.viewpoints ?? []);
  const [papersLoading, setPapersLoading] = useState(() => !initialPapersPage1);
  const [papersError, setPapersError] = useState<string | null>(null);
  const [paperWindow, setPaperWindow] = useState<'recent3y' | 'all'>('recent3y');
  const [onlyBridgedPapers, setOnlyBridgedPapers] = useState(false);

  const detailRef = useRef<HTMLDivElement | null>(null);

  const stageLabel = (stage: BridgeStage) =>
    lang === 'en' ? BRIDGE_STAGE_LABELS_EN[stage] : BRIDGE_STAGE_LABELS[stage];

  // Fetch full bridges dataset once so pipeline stage counts stay accurate and client-side switching is instant
  useEffect(() => {
    let cancelled = false;
    const cached = getCachedApiGet<{ bridges: PaperProductBridgeRecord[] }>('/api/paper-product-bridges');
    if (cached) {
      setAllBridges(cached.bridges);
      setLoading(false);
      setBridgesError(null);
      return;
    }
    setLoading(true);
    setBridgesError(null);
    apiGet<{ bridges: PaperProductBridgeRecord[] }>('/api/paper-product-bridges')
      .then((res) => {
        if (!cancelled) {
          setAllBridges(res.bridges);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setBridgesError(
            err instanceof Error
              ? err.message
              : t('加载科研转化追踪失败', 'Failed to load lab-to-market bridges')
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  // Fetch full paper archive within the API's max limit=100 (parallel-paginating if total > 100)
  useEffect(() => {
    let cancelled = false;
    const cachedPage1 = getCachedApiGet<{ viewpoints: ViewpointRecord[]; total?: number }>(
      '/api/viewpoints?platform=paper&page=1&limit=100'
    );
    if (cachedPage1 && (cachedPage1.total ?? cachedPage1.viewpoints.length) <= 100) {
      setPapers(cachedPage1.viewpoints);
      setPapersLoading(false);
      setPapersError(null);
      return;
    }

    if (!cachedPage1) setPapersLoading(true);
    setPapersError(null);

    (async () => {
      try {
        const first =
          cachedPage1 ??
          (await apiGet<{ viewpoints: ViewpointRecord[]; total?: number }>(
            '/api/viewpoints?platform=paper&page=1&limit=100'
          ));
        let collected = first.viewpoints ?? [];
        const totalPapers = first.total ?? collected.length;
        if (totalPapers > 100) {
          const pages = Math.min(5, Math.ceil(totalPapers / 100));
          const extraPages = await Promise.all(
            Array.from({ length: pages - 1 }, (_, i) =>
              apiGet<{ viewpoints: ViewpointRecord[] }>(
                `/api/viewpoints?platform=paper&page=${i + 2}&limit=100`
              )
            )
          );
          for (const next of extraPages) {
            collected = collected.concat(next.viewpoints ?? []);
          }
        }
        if (!cancelled) setPapers(collected);
      } catch (err) {
        if (!cancelled) {
          setPapersError(
            err instanceof Error
              ? err.message
              : t('加载科研论文库失败', 'Failed to load research papers')
          );
        }
      } finally {
        if (!cancelled) setPapersLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  // Map paperViewpointId -> bridge for cross-linking in the Papers archive
  const bridgeByPaperId = useMemo(() => {
    const map = new Map<string, PaperProductBridgeRecord>();
    for (const b of allBridges) {
      map.set(b.paperViewpoint.id, b);
    }
    return map;
  }, [allBridges]);

  // Domain- & search-filtered bridges (before stage filter, used for stage pipeline counts)
  const bridgesBeforeStage = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allBridges.filter((b) => {
      if (domainFilter !== 'all' && b.domainTag !== domainFilter) return false;
      if (!q) return true;
      const hay = [
        b.themeTitle,
        b.domainTag,
        b.translationMechanism,
        b.commercialSignal,
        b.paperViewpoint.summary,
        b.paperViewpoint.source?.title ?? '',
        b.paperViewpoint.leader.name,
        b.paperViewpoint.leader.nameCn ?? '',
        b.paperViewpoint.leader.company,
        ...b.industryViewpoints.flatMap((iv) => [
          iv.summary,
          iv.leader.name,
          iv.leader.nameCn ?? '',
          iv.leader.company,
        ]),
      ]
        .join(' ')
        .toLowerCase();
      return (
        hay.includes(q) ||
        matchesLeaderQuery(b.paperViewpoint.leader, searchQuery) ||
        b.industryViewpoints.some((iv) => matchesLeaderQuery(iv.leader, searchQuery))
      );
    });
  }, [allBridges, domainFilter, searchQuery]);

  // Stage statistics across current domain/search scope
  const stageStats = useMemo(() => {
    return BRIDGE_STAGES.map((stage) => {
      const items = bridgesBeforeStage.filter((b) => b.stage === stage);
      const lags = items.map((b) => b.estimatedLagMonths).filter((n) => Number.isFinite(n));
      const minLag = lags.length > 0 ? Math.min(...lags) : null;
      const maxLag = lags.length > 0 ? Math.max(...lags) : null;
      return {
        stage,
        count: items.length,
        minLag,
        maxLag,
      };
    });
  }, [bridgesBeforeStage]);

  // Final visible bridges after stage filter & sort
  const filteredBridges = useMemo(() => {
    const list =
      stageFilter === 'all'
        ? bridgesBeforeStage
        : bridgesBeforeStage.filter((b) => b.stage === stageFilter);
    return [...list].sort((a, b) =>
      sortOrder === 'lag_asc'
        ? a.estimatedLagMonths - b.estimatedLagMonths
        : b.estimatedLagMonths - a.estimatedLagMonths
    );
  }, [bridgesBeforeStage, stageFilter, sortOrder]);

  // Keep selectedBridgeId valid when filters change
  useEffect(() => {
    if (filteredBridges.length === 0) {
      setSelectedBridgeId(null);
      return;
    }
    if (!selectedBridgeId || !filteredBridges.some((b) => b.id === selectedBridgeId)) {
      setSelectedBridgeId(filteredBridges[0].id);
    }
  }, [filteredBridges, selectedBridgeId]);

  const activeBridge = useMemo(
    () => filteredBridges.find((b) => b.id === selectedBridgeId) ?? filteredBridges[0] ?? null,
    [filteredBridges, selectedBridgeId]
  );

  // Filtered papers archive
  const filteredPapers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return papers.filter((vp) => {
      if (domainFilter !== 'all' && vp.domainTag !== domainFilter) return false;
      if (paperWindow === 'recent3y') {
        const yr = new Date(vp.publishedAt).getUTCFullYear();
        if (Number.isFinite(yr) && yr < 2024) return false;
      }
      if (onlyBridgedPapers && !bridgeByPaperId.has(vp.id)) return false;
      if (!q) return true;
      const hay = [
        vp.summary,
        vp.evidenceQuote,
        vp.reasoningPremise ?? '',
        vp.source?.title ?? '',
        vp.sourceCitation ?? '',
        vp.leader.name,
        vp.leader.nameCn ?? '',
        vp.leader.company,
        vp.domainTag,
      ]
        .join(' ')
        .toLowerCase();
      return hay.includes(q) || matchesLeaderQuery(vp.leader, searchQuery);
    });
  }, [papers, domainFilter, paperWindow, onlyBridgedPapers, bridgeByPaperId, searchQuery]);

  // Group filtered papers by year (newest >= 2024 descending -> Classic <= 2023)
  const papersByYearGroup = useMemo(() => {
    const groups = new Map<string, ViewpointRecord[]>();
    for (const vp of filteredPapers) {
      const yr = new Date(vp.publishedAt).getUTCFullYear();
      const key = Number.isFinite(yr) && yr >= 2024 ? String(yr) : 'classic';
      const arr = groups.get(key) ?? [];
      arr.push(vp);
      groups.set(key, arr);
    }
    const numericYears = Array.from(groups.keys())
      .filter((k) => k !== 'classic')
      .sort((a, b) => Number(b) - Number(a));
    const order = [...numericYears, ...(groups.has('classic') ? ['classic'] : [])];
    return order
      .filter((k) => (groups.get(k)?.length ?? 0) > 0)
      .map((key) => ({
        key,
        label:
          key === 'classic'
            ? t('经典奠基论文（2023 及以前）', 'Foundational Papers (2023 & Earlier)')
            : t(`${key} 年前沿突破`, `${key} Frontier Breakthroughs`),
        items: groups.get(key)!,
      }));
  }, [filteredPapers, t]);

  const latestPaperYear = useMemo(() => {
    let maxYear = 2026;
    for (const vp of papers) {
      const yr = new Date(vp.publishedAt).getUTCFullYear();
      if (Number.isFinite(yr) && yr > maxYear) maxYear = yr;
    }
    return maxYear;
  }, [papers]);

  const recentPaperCount = useMemo(
    () =>
      papers.filter((vp) => {
        const yr = new Date(vp.publishedAt).getUTCFullYear();
        return !Number.isFinite(yr) || yr >= 2024;
      }).length,
    [papers]
  );

  // Domains that exist in either bridges or papers (with counts for current section, always keeping active selection)
  const availableDomains = useMemo(() => {
    const counts = new Map<string, number>();
    const unionSet = new Set<string>();
    for (const b of allBridges) unionSet.add(b.domainTag);
    for (const p of papers) unionSet.add(p.domainTag);
    if (domainFilter !== 'all') unionSet.add(domainFilter);

    const sourceItems = section === 'bridges' ? allBridges : papers;
    for (const item of sourceItems) {
      counts.set(item.domainTag, (counts.get(item.domainTag) ?? 0) + 1);
    }
    return DOMAIN_TAGS.filter((d) => unionSet.has(d)).map((d) => ({
      domain: d,
      count: counts.get(d) ?? 0,
    }));
  }, [section, allBridges, papers, domainFilter]);

  const handleJumpToBridge = (bridge: PaperProductBridgeRecord) => {
    setDomainFilter('all');
    setStageFilter('all');
    setSearchQuery('');
    setSelectedBridgeId(bridge.id);
    setSection('bridges');
    window.setTimeout(() => {
      detailRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 60);
  };

  const handleResetFilters = () => {
    setDomainFilter('all');
    setStageFilter('all');
    setSearchQuery('');
    setOnlyBridgedPapers(false);
  };

  const hasActiveFilters =
    domainFilter !== 'all' ||
    stageFilter !== 'all' ||
    searchQuery.trim().length > 0 ||
    (section === 'papers' && onlyBridgedPapers);

  return (
    <div className="space-y-6">
      {/* Editorial Header + View Switcher */}
      <div className="pb-5 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1 max-w-2xl">
          <h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-50 [text-wrap:balance]">
            {t('科研论文 → 产业落地追踪', 'Lab-to-Market Research Tracker')}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {t(
              '从源头论文突破、工程转化卡点到产业 CEO 资本开支时间表，按成熟度清晰拆解技术商业化进程。',
              'Trace frontier breakthroughs from source papers and commercialization bottlenecks to CEO CapEx timelines.'
            )}
          </p>
        </div>

        <div
          className="inline-flex items-center self-start sm:self-auto rounded-lg border border-slate-200 bg-slate-100 p-1 dark:border-slate-800 dark:bg-slate-900 shrink-0"
          role="tablist"
          aria-label={t('科研追踪视图切换', 'Switch research view')}
        >
          <button
            type="button"
            role="tab"
            aria-selected={section === 'bridges'}
            onClick={() => setSection('bridges')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              section === 'bridges'
                ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-slate-50'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            {t('转化管线拆解', 'Conversion Pipeline')}{' '}
            <span className="font-mono tabular-nums opacity-70">{allBridges.length}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={section === 'papers'}
            onClick={() => setSection('papers')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              section === 'papers'
                ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-slate-50'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            {t('前沿论文档案', 'Paper Archive')}{' '}
            <span className="font-mono tabular-nums opacity-70">
              {paperWindow === 'recent3y' ? recentPaperCount : papers.length}
            </span>
          </button>
        </div>
      </div>

      {/* Layer 1: 4-Stage Pipeline Overview Strip (visible in Conversion Pipeline view) */}
      {section === 'bridges' && (
        <div
          className="rounded-lg bg-white dark:bg-[#11141B] border border-slate-200 dark:border-slate-800 overflow-hidden"
          role="region"
          aria-label={t('商业化成熟度管线分布', 'Commercialization maturity pipeline')}
        >
          <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 divide-x divide-slate-200 dark:divide-slate-800">
            {stageStats.map((stat, idx) => {
              const isSelected = stageFilter === stat.stage;
              const lagRange =
                stat.minLag === null
                  ? '—'
                  : stat.minLag === stat.maxLag
                    ? t(`约 ${stat.minLag} 个月`, `~${stat.minLag} mo`)
                    : t(`${stat.minLag}–${stat.maxLag} 个月`, `${stat.minLag}–${stat.maxLag} mo`);

              return (
                <button
                  key={stat.stage}
                  type="button"
                  onClick={() =>
                    setStageFilter((prev) => (prev === stat.stage ? 'all' : stat.stage))
                  }
                  aria-pressed={isSelected}
                  className={`relative text-left px-4 py-3.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-600 ${
                    isSelected
                      ? 'bg-slate-50 dark:bg-slate-800/70'
                      : 'hover:bg-slate-50/70 dark:hover:bg-slate-900/50'
                  }`}
                >
                  {/* Top progress hairline bar indicating active filter */}
                  <div
                    className={`absolute inset-x-0 top-0 h-0.5 transition-opacity ${
                      STAGE_BAR_TONES[stat.stage]
                    } ${isSelected ? 'opacity-100' : 'opacity-20'}`}
                  />

                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className={`font-semibold ${STAGE_TEXT_TONES[stat.stage]}`}>
                      <span className="font-mono tabular-nums opacity-60 mr-1.5">
                        0{idx + 1}
                      </span>
                      {stageLabel(stat.stage)}
                    </span>
                    <span className="font-mono tabular-nums text-base font-semibold text-slate-900 dark:text-slate-100">
                      {stat.count}
                    </span>
                  </div>

                  <div className="mt-1.5 flex items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                    <span className="truncate">
                      {lang === 'en'
                        ? BRIDGE_STAGE_SUBTITLES[stat.stage].en
                        : BRIDGE_STAGE_SUBTITLES[stat.stage].zh}
                    </span>
                    <span className="font-mono tabular-nums shrink-0">{lagRange}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Layer 2: Unified Compact Filter Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[240px]">
          <div className="relative flex-1 min-w-[200px] max-w-md">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                section === 'bridges'
                  ? t(
                      '搜索技术主题、论文、大佬或落地方向（如 AlphaFold、量子、世界模型）…',
                      'Search themes, papers, leaders, or products...'
                    )
                  : t(
                      '搜索论文成果、攻克难题（如 Willow、AlphaEvolve、NSA、量子纠错）…',
                      'Search papers, breakthroughs (Willow, AlphaEvolve, NSA)...'
                    )
              }
              className="w-full h-9 pl-9 pr-3 text-xs rounded-md bg-white dark:bg-[#11141B] border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/25"
            />
          </div>

          <select
            value={domainFilter}
            onChange={(e) => setDomainFilter(e.target.value)}
            className="h-9 px-3 text-xs font-medium rounded-md bg-white dark:bg-[#11141B] border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 shrink-0"
            aria-label={t('筛选赛道', 'Filter domain')}
          >
            <option value="all">{t('全部赛道', 'All Domains')}</option>
            {availableDomains.map(({ domain, count }) => (
              <option key={domain} value={domain}>
                {localizeDomain(domain, lang)} ({count})
              </option>
            ))}
          </select>

          {section === 'papers' && (
            <>
              <div className="inline-flex items-center rounded-md border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900 p-0.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setPaperWindow('recent3y')}
                  className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                    paperWindow === 'recent3y'
                      ? 'bg-white text-slate-900 shadow-2xs dark:bg-slate-800 dark:text-slate-50'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {t(`前沿期 (2024–${latestPaperYear})`, `2024–${latestPaperYear}`)}
                </button>
                <button
                  type="button"
                  onClick={() => setPaperWindow('all')}
                  className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                    paperWindow === 'all'
                      ? 'bg-white text-slate-900 shadow-2xs dark:bg-slate-800 dark:text-slate-50'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {t(`全部 (${papers.length})`, `All (${papers.length})`)}
                </button>
              </div>

              <button
                type="button"
                onClick={() => setOnlyBridgedPapers((prev) => !prev)}
                aria-pressed={onlyBridgedPapers}
                className={`h-9 px-3 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                  onlyBridgedPapers
                    ? 'border-slate-900 bg-slate-900 text-white dark:border-slate-100 dark:bg-slate-100 dark:text-slate-900'
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11141B] text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-900'
                }`}
              >
                {t('仅看已进入转化管线', 'In Pipeline Only')}
              </button>
            </>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {section === 'bridges' && (
            <button
              type="button"
              onClick={() => setSortOrder((prev) => (prev === 'lag_asc' ? 'lag_desc' : 'lag_asc'))}
              className="inline-flex items-center gap-1.5 h-9 px-3 text-xs font-medium rounded-md bg-white dark:bg-[#11141B] border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-900 whitespace-nowrap"
            >
              <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" />
              {sortOrder === 'lag_asc'
                ? t('按落地周期：近到远', 'Lag: Shortest first')
                : t('按落地周期：远到近', 'Lag: Longest first')}
            </button>
          )}

          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="inline-flex items-center gap-1 h-9 px-2.5 text-xs font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 whitespace-nowrap"
            >
              <X className="w-3.5 h-3.5" />
              {t('重置筛选', 'Reset')}
            </button>
          )}
        </div>
      </div>

      {section === 'bridges' && bridgesError && (
        <div className="p-4 rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 text-xs text-red-700 dark:text-red-300">
          {bridgesError}
        </div>
      )}
      {section === 'papers' && papersError && (
        <div className="p-4 rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 text-xs text-red-700 dark:text-red-300">
          {papersError}
        </div>
      )}

      {/* Layer 3A: Master-Detail Lab-to-Market Pipeline */}
      {section === 'bridges' ? (
        loading ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-5 h-[520px] rounded-lg bg-white dark:bg-[#11141B] border border-slate-200 dark:border-slate-800 animate-pulse" />
            <div className="lg:col-span-7 h-[520px] rounded-lg bg-white dark:bg-[#11141B] border border-slate-200 dark:border-slate-800 animate-pulse" />
          </div>
        ) : filteredBridges.length === 0 ? (
          <div className="py-16 text-center rounded-lg bg-white dark:bg-[#11141B] border border-slate-200 dark:border-slate-800 space-y-3">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {t(
                '当前筛选条件下暂无匹配的转化管线条目。',
                'No lab-to-market items match the current filters.'
              )}
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="px-3.5 py-1.5 text-xs font-medium rounded-md bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900"
              >
                {t('查看全部转化管线', 'Show All Bridges')}
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left Directory List */}
            <div className="lg:col-span-5 rounded-lg bg-white dark:bg-[#11141B] border border-slate-200 dark:border-slate-800 overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-900 dark:text-slate-100">
                  {stageFilter === 'all'
                    ? t('转化目录', 'Conversion Index')
                    : `${stageLabel(stageFilter)} · ${t('筛选结果', 'Filtered')}`}
                </span>
                <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                  {t(`共 ${filteredBridges.length} 条`, `${filteredBridges.length} items`)}
                </span>
              </div>

              <div className="divide-y divide-slate-200/80 dark:divide-slate-800 lg:max-h-[760px] lg:overflow-y-auto">
                {filteredBridges.map((bridge, idx) => {
                  const isActive = activeBridge?.id === bridge.id;
                  const { breakthrough, outcome } = splitThemeTitle(bridge.themeTitle);
                  return (
                    <button
                      key={bridge.id}
                      type="button"
                      onClick={() => {
                        setSelectedBridgeId(bridge.id);
                        if (window.innerWidth < 1024) {
                          window.setTimeout(() => {
                            detailRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                          }, 40);
                        }
                      }}
                      aria-current={isActive ? 'true' : undefined}
                      className={`w-full text-left px-4 py-3.5 transition-colors flex items-start justify-between gap-3 ${
                        isActive
                          ? 'bg-slate-100/90 dark:bg-slate-800/80'
                          : 'hover:bg-slate-50 dark:hover:bg-slate-900/50'
                      }`}
                    >
                      <div className="min-w-0 space-y-1.5 flex-1">
                        <div className="flex items-center justify-between gap-2 text-[11px]">
                          <div className="flex items-center gap-1.5 min-w-0 truncate">
                            <span className="font-mono tabular-nums text-slate-400">
                              {String(idx + 1).padStart(2, '0')}
                            </span>
                            <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
                              ·
                            </span>
                            <span className={`font-semibold whitespace-nowrap ${STAGE_TEXT_TONES[bridge.stage]}`}>
                              {stageLabel(bridge.stage)}
                            </span>
                            <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
                              ·
                            </span>
                            <span className="text-slate-500 dark:text-slate-400 truncate">
                              {localizeDomain(bridge.domainTag, lang)}
                            </span>
                          </div>
                          <span className="font-mono tabular-nums text-slate-600 dark:text-slate-300 shrink-0">
                            ~{bridge.estimatedLagMonths}
                            {t('个月', 'm')}
                          </span>
                        </div>

                        <p
                          className={`text-sm font-semibold leading-snug ${
                            isActive
                              ? 'text-slate-950 dark:text-white'
                              : 'text-slate-800 dark:text-slate-200'
                          }`}
                        >
                          {breakthrough}
                        </p>

                        {outcome && (
                          <p className="text-xs text-slate-600 dark:text-slate-400 leading-snug line-clamp-1">
                            → {outcome}
                          </p>
                        )}

                        <div className="flex items-center gap-2 text-[11px] text-slate-400 dark:text-slate-500">
                          <span className="truncate">
                            {bridge.paperViewpoint.leader.nameCn || bridge.paperViewpoint.leader.name}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums whitespace-nowrap">
                            {t(
                              `${bridge.industryViewpoints.length} 位产业呼应`,
                              `${bridge.industryViewpoints.length} industry echoes`
                            )}
                          </span>
                        </div>
                      </div>

                      <ChevronRight
                        className={`w-4 h-4 shrink-0 mt-1 transition-transform ${
                          isActive
                            ? 'text-slate-900 dark:text-slate-100 translate-x-0.5'
                            : 'text-slate-300 dark:text-slate-700'
                        }`}
                      />
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Right Deep-Read Editorial Dossier */}
            {activeBridge && (
              <div
                ref={detailRef}
                className="lg:col-span-7 lg:sticky lg:top-6 rounded-lg bg-white dark:bg-[#11141B] border border-slate-200 dark:border-slate-800 overflow-hidden"
              >
                {/* Dossier Header */}
                <div className="p-6 border-b border-slate-200 dark:border-slate-800 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                      <span className={`font-semibold ${STAGE_TEXT_TONES[activeBridge.stage]}`}>
                        {stageLabel(activeBridge.stage)}
                      </span>
                      <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
                        ·
                      </span>
                      <span className="text-slate-600 dark:text-slate-300">
                        {localizeDomain(activeBridge.domainTag, lang)}
                      </span>
                      <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
                        ·
                      </span>
                      <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                        {t(
                          `预计商业转化滞后 ~${activeBridge.estimatedLagMonths} 个月`,
                          `Est. lag ~${activeBridge.estimatedLagMonths} mo`
                        )}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {activeBridge.industryViewpoints[0] && (
                        <button
                          type="button"
                          onClick={() =>
                            onStartPkPair(
                              activeBridge.paperViewpoint.leaderId,
                              activeBridge.industryViewpoints[0].leaderId,
                              activeBridge.domainTag
                            )
                          }
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
                        >
                          <Scale className="w-3.5 h-3.5" />
                          {t('学术 vs 产业 PK', 'Lab vs Industry PK')}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          openSaveToNotebook({
                            itemType: 'bridge',
                            viewpointId: activeBridge.paperViewpoint.id,
                            viewpoint: activeBridge.paperViewpoint,
                            title: `${t('科研→产业：', 'Lab→Market: ')}${activeBridge.themeTitle}`,
                            excerpt: `【转化阶段】${stageLabel(activeBridge.stage)}（预计滞后 ${activeBridge.estimatedLagMonths} 个月）\n【传导机制】${activeBridge.translationMechanism}\n【商业观测信号】${activeBridge.commercialSignal}`,
                          })
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md text-slate-600 dark:text-slate-300 hover:text-blue-700 dark:hover:text-blue-400 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
                      >
                        <BookmarkPlus className="w-3.5 h-3.5" />
                        {t('收入研报本', 'Save')}
                      </button>
                    </div>
                  </div>

                  <h2 className="text-lg sm:text-xl font-semibold leading-snug text-slate-900 dark:text-slate-50 [text-wrap:balance]">
                    {activeBridge.themeTitle}
                  </h2>

                  {/* 4-Step Maturity Progress Track */}
                  <div className="pt-1">
                    <div className="grid grid-cols-4 gap-2">
                      {BRIDGE_STAGES.map((st, idx) => {
                        const currentIdx = stageStepIndex(activeBridge.stage);
                        const reached = idx <= currentIdx;
                        const isCurrent = idx === currentIdx;
                        return (
                          <div key={st} className="space-y-1.5">
                            <div
                              className={`h-1 rounded-full ${
                                reached
                                  ? STAGE_BAR_TONES[activeBridge.stage]
                                  : 'bg-slate-200 dark:bg-slate-800'
                              } ${isCurrent ? 'opacity-100' : reached ? 'opacity-45' : 'opacity-100'}`}
                            />
                            <div
                              className={`text-[11px] truncate ${
                                isCurrent
                                  ? `font-semibold ${STAGE_TEXT_TONES[activeBridge.stage]}`
                                  : reached
                                    ? 'text-slate-600 dark:text-slate-300'
                                    : 'text-slate-400 dark:text-slate-600'
                              }`}
                            >
                              {stageLabel(st)}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Dossier Body: 3 Clean Hairline-Divided Chapters */}
                <div className="divide-y divide-slate-200 dark:divide-slate-800">
                  {/* Chapter 01: Source Paper Breakthrough */}
                  <section className="p-6 space-y-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-xs font-semibold tracking-wide text-slate-500 dark:text-slate-400">
                        {t('01. 源头突破（攻克了什么）', '01. Source Breakthrough')}
                      </h3>
                      <span className="text-xs font-mono tabular-nums text-slate-400">
                        {formatDateShort(activeBridge.paperViewpoint.publishedAt)}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => onOpenLeader(activeBridge.paperViewpoint.leaderId)}
                        className="flex items-center gap-2.5 text-left group"
                      >
                        <LeaderAvatar
                          name={activeBridge.paperViewpoint.leader.name}
                          avatarUrl={activeBridge.paperViewpoint.leader.avatarUrl}
                          initials={activeBridge.paperViewpoint.leader.avatarInitials}
                          tone={activeBridge.paperViewpoint.leader.avatarTone}
                          size="sm"
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 group-hover:underline">
                            {activeBridge.paperViewpoint.leader.name}
                            {activeBridge.paperViewpoint.leader.nameCn
                              ? ` · ${activeBridge.paperViewpoint.leader.nameCn}`
                              : ''}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">
                            {activeBridge.paperViewpoint.leader.company}
                          </p>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => onSelectEvidence(activeBridge.paperViewpoint)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline whitespace-nowrap"
                      >
                        {t('打开论文原文与证据', 'Open Paper Evidence')}
                        <ExternalLink className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {activeBridge.paperViewpoint.source?.title && (
                      <p className="text-xs font-mono text-slate-500 dark:text-slate-400 leading-relaxed">
                        {activeBridge.paperViewpoint.source.title}
                      </p>
                    )}

                    <p className="text-sm leading-7 text-slate-800 dark:text-slate-200 max-w-2xl">
                      {activeBridge.paperViewpoint.summary}
                    </p>
                  </section>

                  {/* Chapter 02: Translation Mechanism & Commercial Signals */}
                  <section className="p-6 bg-slate-50/50 dark:bg-slate-900/30 space-y-5">
                    <h3 className="text-xs font-semibold tracking-wide text-slate-500 dark:text-slate-400">
                      {t('02. 产业传导机制与商业化卡点', '02. Translation Mechanism & Bottlenecks')}
                    </h3>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="space-y-1.5">
                        <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                          {t('如何传导至产业', 'How It Translates')}
                        </div>
                        <p className="text-sm leading-6 text-slate-700 dark:text-slate-300">
                          {activeBridge.translationMechanism}
                        </p>
                      </div>

                      <div className="space-y-1.5">
                        <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                          {t('商业化验证卡点与观测信号', 'Key Commercial Signals')}
                        </div>
                        <p className="text-sm leading-6 text-slate-600 dark:text-slate-400">
                          {activeBridge.commercialSignal}
                        </p>
                      </div>
                    </div>
                  </section>

                  {/* Chapter 03: Linked Industry CEO CapEx / Roadmap */}
                  <section className="p-6 space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-xs font-semibold tracking-wide text-slate-500 dark:text-slate-400">
                        {t('03. 谁在押注（产业 CEO 资本开支与落地时间表）', '03. Industry CEO CapEx & Timelines')}
                      </h3>
                      <span className="text-xs font-mono tabular-nums text-slate-400">
                        {t(
                          `${activeBridge.industryViewpoints.length} 位呼应`,
                          `${activeBridge.industryViewpoints.length} echoes`
                        )}
                      </span>
                    </div>

                    <div className="divide-y divide-slate-200/80 dark:divide-slate-800">
                      {activeBridge.industryViewpoints.map((vp) => (
                        <div key={vp.id} className="py-3.5 first:pt-0 last:pb-0 space-y-2">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <button
                              type="button"
                              onClick={() => onOpenLeader(vp.leaderId)}
                              className="inline-flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-slate-100 hover:underline min-w-0"
                            >
                              <LeaderAvatar
                                name={vp.leader.name}
                                avatarUrl={vp.leader.avatarUrl}
                                initials={vp.leader.avatarInitials}
                                tone={vp.leader.avatarTone}
                                size="xs"
                              />
                              <span className="truncate">
                                {vp.leader.name}
                                {vp.leader.nameCn ? ` · ${vp.leader.nameCn}` : ''}
                              </span>
                              <span className="font-normal text-slate-500 dark:text-slate-400 truncate">
                                {vp.leader.company}
                              </span>
                            </button>

                            <div className="flex items-center gap-3 text-xs shrink-0">
                              <span className="font-mono tabular-nums text-blue-700 dark:text-blue-400">
                                {forecastTarget(vp)?.label ?? t('无明确期限', 'Open horizon')}
                              </span>
                              <button
                                type="button"
                                onClick={() => onSelectEvidence(vp)}
                                className="inline-flex items-center gap-1 text-slate-500 hover:text-blue-700 dark:hover:text-blue-400"
                              >
                                {t('原声溯源', 'Source')}
                                <ExternalLink className="w-3 h-3" />
                              </button>
                            </div>
                          </div>

                          <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                            {vp.summary}
                          </p>
                        </div>
                      ))}
                    </div>
                  </section>
                </div>
              </div>
            )}
          </div>
        )
      ) : (
        /* Layer 3B: Year-Grouped Frontier Paper Archive Linked to Conversion Pipeline */
        <div className="space-y-6">
          {papersLoading ? (
            <div className="space-y-3">
              {[0, 1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-28 rounded-lg bg-white dark:bg-[#11141B] border border-slate-200 dark:border-slate-800 animate-pulse"
                />
              ))}
            </div>
          ) : papersByYearGroup.length === 0 ? (
            <div className="py-16 text-center rounded-lg bg-white dark:bg-[#11141B] border border-slate-200 dark:border-slate-800 space-y-3">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {t(
                  '当前筛选条件下暂无对应科研论文，请切换赛道或清空搜索词。',
                  'No papers match the current filter or search query.'
                )}
              </p>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="px-3.5 py-1.5 text-xs font-medium rounded-md bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900"
                >
                  {t('清空筛选条件', 'Clear Filters')}
                </button>
              )}
            </div>
          ) : (
            papersByYearGroup.map((group) => (
              <section
                key={group.key}
                className="rounded-lg bg-white dark:bg-[#11141B] border border-slate-200 dark:border-slate-800 overflow-hidden"
              >
                <div className="px-5 py-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40 flex items-center justify-between">
                  <h2 className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                    {group.label}
                  </h2>
                  <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                    {t(`${group.items.length} 篇`, `${group.items.length} papers`)}
                  </span>
                </div>

                <div className="divide-y divide-slate-200/80 dark:divide-slate-800">
                  {group.items.map((vp) => {
                    const linkedBridge = bridgeByPaperId.get(vp.id);
                    return (
                      <article
                        key={vp.id}
                        className="px-5 py-4 hover:bg-slate-50/50 dark:hover:bg-slate-900/30 transition-colors space-y-2"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 min-w-0">
                            <span className="font-mono tabular-nums text-slate-400">
                              {formatDateShort(vp.publishedAt)}
                            </span>
                            <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
                              ·
                            </span>
                            <span className="font-medium text-indigo-700 dark:text-indigo-400">
                              {localizeDomain(vp.domainTag, lang)}
                            </span>
                            <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
                              ·
                            </span>
                            <button
                              type="button"
                              onClick={() => onOpenLeader(vp.leaderId)}
                              className="inline-flex items-center gap-1.5 text-slate-700 dark:text-slate-200 hover:underline min-w-0"
                            >
                              <LeaderAvatar
                                name={vp.leader.name}
                                avatarUrl={vp.leader.avatarUrl}
                                initials={vp.leader.avatarInitials}
                                tone={vp.leader.avatarTone}
                                size="xs"
                              />
                              <span className="font-medium truncate">
                                {vp.leader.name}
                                {vp.leader.nameCn ? ` · ${vp.leader.nameCn}` : ''}
                              </span>
                              <span className="text-slate-400 hidden sm:inline truncate">
                                ({vp.leader.company})
                              </span>
                            </button>
                          </div>

                          {linkedBridge && (
                            <button
                              type="button"
                              onClick={() => handleJumpToBridge(linkedBridge)}
                              className={`inline-flex items-center gap-1 text-xs font-semibold hover:underline whitespace-nowrap shrink-0 ${STAGE_TEXT_TONES[linkedBridge.stage]}`}
                            >
                              <span>
                                {t(
                                  `转化管线：${stageLabel(linkedBridge.stage)} (~${linkedBridge.estimatedLagMonths}个月)`,
                                  `In Pipeline: ${stageLabel(linkedBridge.stage)} (~${linkedBridge.estimatedLagMonths}m)`
                                )}
                              </span>
                              <ArrowRight className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>

                        {(vp.source?.title || vp.sourceCitation) && (
                          <p className="text-xs font-mono text-slate-500 dark:text-slate-400 leading-snug">
                            {vp.sourceCitation || vp.source?.title}
                          </p>
                        )}

                        <h3 className="text-sm font-medium leading-relaxed text-slate-900 dark:text-slate-100 max-w-3xl">
                          <button
                            type="button"
                            onClick={() => onSelectEvidence(vp)}
                            className="text-left hover:text-blue-700 dark:hover:text-blue-400 transition-colors"
                          >
                            {vp.summary}
                          </button>
                        </h3>

                        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                          {vp.reasoningPremise ? (
                            <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-1 max-w-2xl">
                              {t('核心意义：', 'Significance: ')}
                              {vp.reasoningPremise}
                            </p>
                          ) : (
                            <span />
                          )}

                          <div className="flex items-center gap-3 shrink-0">
                            <button
                              type="button"
                              onClick={() => onSelectEvidence(vp)}
                              className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline whitespace-nowrap"
                            >
                              {t('论文原文与引文', 'Paper & Excerpt')}
                              <ExternalLink className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                openSaveToNotebook({
                                  itemType: 'viewpoint',
                                  viewpointId: vp.id,
                                  viewpoint: vp,
                                  title: `[论文突破] ${vp.leader.name}：${vp.summary}`,
                                  excerpt: `${vp.summary}\n论文原文：“${vp.evidenceQuote}”`,
                                })
                              }
                              className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 whitespace-nowrap"
                            >
                              <BookmarkPlus className="w-3.5 h-3.5" />
                              {t('收藏', 'Save')}
                            </button>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </section>
            ))
          )}
        </div>
      )}
    </div>
  );
}
