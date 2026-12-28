import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, Loader2, Scale, Search, Sparkles, X } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext.tsx';
import { apiGet, apiPost, getCachedApiGet } from '../lib/api.ts';
import { DOMAIN_TAGS } from '../lib/constants.ts';
import { FORECAST_METHOD, FORECAST_WINDOWS, MAX_FORECAST_QUERY_LENGTH, matchesForecastQuery, settledForecastOutcome } from '../lib/forecastTimeline.ts';
import { forecastResearchNotice, type ForecastResearchNotice, type ForecastResearchPreview } from '../lib/format.ts';
import type { HorizonMatrixResponse, LeaderRecord, ViewpointRecord } from '../types/research.ts';
import { ForecastEntryCard } from './ForecastEntryCard.tsx';

interface HorizonMatrixViewProps {
  leaders: LeaderRecord[];
  onSelectEvidence: (vp: ViewpointRecord) => void;
  onOpenLeader: (id: string) => void;
  onStartPkPair: (leaderAId: string, leaderBId: string, domainTag?: string) => void;
}

type WindowKey = (typeof FORECAST_WINDOWS)[number]['key'];
type PrimaryPerspective = 'future' | 'expired' | 'other';
type OtherArchiveKey = 'undated' | 'beyond' | 'unverified';

const SHORT_WINDOW_LABELS: Record<WindowKey, string> = {
  '1m': '1 个月内',
  '3m': '1–3 个月',
  '6m': '3–6 个月',
  '9m': '6–9 个月',
  '12m': '9–12 个月',
  '3y': '1–3 年',
  '5y': '3–5 年',
  '10y': '5–10 年',
};

const OTHER_ARCHIVE_TABS: Array<{ key: OtherArchiveKey; label: string; description: string }> = [
  {
    key: 'undated',
    label: '开放期限',
    description: '收录未绑定固定日历节点的长期方向预判与开放式趋势观点，便于与明确目标期预测对照观察。',
  },
  {
    key: 'beyond',
    label: '超过十年',
    description: '目标跨度超过未来十年的超长期文明级与基础设施级判断。',
  },
  {
    key: 'unverified',
    label: '信源待核',
    description: '库内预测暂缺可用于计算的已核实原话出处或日期，暂无法归入精确窗口。',
  },
];

export function HorizonMatrixView({
  leaders,
  onSelectEvidence,
  onOpenLeader,
  onStartPkPair,
}: HorizonMatrixViewProps) {
  const { lang, t } = useLanguage();
  const [matrix, setMatrix] = useState<HorizonMatrixResponse | null>(
    () => getCachedApiGet<HorizonMatrixResponse>('/api/horizon-matrix')
  );
  const [perspective, setPerspective] = useState<PrimaryPerspective>('future');
  const [dueOnly, setDueOnly] = useState(false);
  const [selectedWindow, setSelectedWindow] = useState<WindowKey | 'all'>('all');
  const [otherSubTab, setOtherSubTab] = useState<OtherArchiveKey>('undated');
  const [visibleCount, setVisibleCount] = useState(20);
  const [searchQuery, setSearchQuery] = useState('');
  const [domain, setDomain] = useState('all');
  const [person, setPerson] = useState('');
  const [comparison, setComparison] = useState('');
  const [loadError, setLoadError] = useState('');
  const [synthesis, setSynthesis] = useState<HorizonMatrixResponse['synthesis'] | null>(null);
  const [synthesisError, setSynthesisError] = useState('');
  const [synthesizing, setSynthesizing] = useState(false);
  const synthesisRequest = useRef(0);
  const [verifyingId, setVerifyingId] = useState<string | null>(null);
  const [verifyNotices, setVerifyNotices] = useState<Record<string, ForecastResearchNotice>>({});

  useEffect(() => {
    let active = true;
    const cached = getCachedApiGet<HorizonMatrixResponse>('/api/horizon-matrix');
    if (cached) {
      setMatrix(cached);
      return;
    }
    apiGet<HorizonMatrixResponse>('/api/horizon-matrix')
      .then((result) => {
        if (active) setMatrix(result);
      })
      .catch((error) => {
        if (active) setLoadError(error instanceof Error ? error.message : '加载预测时间线失败');
      });
    return () => {
      active = false;
    };
  }, []);

  const matchesFilters = useCallback((vp: ViewpointRecord) => {
    if (domain !== 'all' && vp.domainTag !== domain) return false;
    if (person && vp.leaderId !== person && vp.leaderId !== comparison) return false;
    return matchesForecastQuery(vp, searchQuery);
  }, [domain, person, comparison, searchQuery]);

  const timeline = matrix?.timeline;

  const filteredWindows = useMemo(
    () =>
      timeline?.windows.map((window) => ({
        ...window,
        entries: window.entries.filter((entry) => matchesFilters(entry.viewpoint)),
      })) ?? [],
    [timeline, matchesFilters]
  );

  const allFutureEntries = useMemo(
    () => filteredWindows.flatMap((w) => w.entries),
    [filteredWindows]
  );

  const expiredEntries = useMemo(
    () => (timeline ? timeline.expired.filter((e) => matchesFilters(e.viewpoint)) : []),
    [timeline, matchesFilters]
  );

  const otherBuckets = useMemo(() => {
    if (!timeline) return { undated: [], beyond: [], unverified: [] };
    return {
      undated: timeline.undated.filter((e) => matchesFilters(e.viewpoint)),
      beyond: timeline.beyond.filter((e) => matchesFilters(e.viewpoint)),
      unverified: timeline.unverified.filter((e) => matchesFilters(e.viewpoint)),
    };
  }, [timeline, matchesFilters]);

  const otherTotalCount =
    otherBuckets.undated.length + otherBuckets.beyond.length + otherBuckets.unverified.length;

  const activeWindow =
    perspective === 'future' && selectedWindow !== 'all'
      ? filteredWindows.find((w) => w.key === selectedWindow) ?? null
      : null;

  const rows = useMemo(() => {
    if (perspective === 'future') {
      return activeWindow ? activeWindow.entries : allFutureEntries;
    }
    if (perspective === 'expired') {
      return dueOnly ? expiredEntries.filter((entry) => !settledForecastOutcome(entry.progress?.label)) : expiredEntries;
    }
    return otherBuckets[otherSubTab];
  }, [perspective, activeWindow, allFutureEntries, expiredEntries, dueOnly, otherBuckets, otherSubTab]);

  const resetSynthesis = () => {
    synthesisRequest.current += 1;
    setSynthesizing(false);
    setSynthesis(null);
    setSynthesisError('');
  };

  const hasActiveFilters =
    domain !== 'all' ||
    Boolean(person) ||
    searchQuery.trim().length > 0 ||
    (perspective === 'expired' && dueOnly) ||
    (perspective === 'future' && selectedWindow !== 'all');

  const handleResetFilters = () => {
    setDomain('all');
    setPerson('');
    setComparison('');
    setSearchQuery('');
    setSelectedWindow('all');
    setDueOnly(false);
    setVisibleCount(20);
    resetSynthesis();
  };

  async function generateSynthesis(windowKey: WindowKey) {
    if (synthesizing) return;
    resetSynthesis();
    const request = synthesisRequest.current;
    setSynthesizing(true);
    try {
      const result = await apiPost<HorizonMatrixResponse['synthesis']>('/api/horizon-synthesis', {
        timeHorizon: windowKey,
        domainTag: domain,
        leaderIds: person ? [person, comparison].filter(Boolean) : undefined,
        query: searchQuery.trim(),
        viewpointIds: rows.map(({ viewpoint }) => viewpoint.id),
      });
      if (request === synthesisRequest.current) setSynthesis(result);
    } catch (error) {
      if (request === synthesisRequest.current) {
        setSynthesisError(error instanceof Error ? error.message : '综合研判生成失败');
      }
    } finally {
      if (request === synthesisRequest.current) setSynthesizing(false);
    }
  }

  async function handleVerifyEntry(viewpointId: string) {
    if (verifyingId) return;
    setVerifyingId(viewpointId);
    setVerifyNotices((prev) => {
      const next = { ...prev };
      delete next[viewpointId];
      return next;
    });
    try {
      const { verification } = await apiPost<{ verification: ForecastResearchPreview }>(
        `/api/viewpoints/${viewpointId}/verify-outcome`, {}
      );
      setVerifyNotices((prev) => ({ ...prev, [viewpointId]: forecastResearchNotice(verification, lang) }));
    } catch (error) {
      setVerifyNotices((prev) => ({
        ...prev,
        [viewpointId]: {
          tone: 'error',
          message: error instanceof Error ? error.message : t('AI 检索失败，请稍后重试', 'AI search failed. Try again later.'),
        },
      }));
    } finally {
      setVerifyingId(null);
    }
  }

  const activeOtherMeta = OTHER_ARCHIVE_TABS.find((t) => t.key === otherSubTab)!;

  return (
    <section aria-label="预测时间线" className="space-y-6">
      {/* Editorial Header + 3-Mode Primary Perspective Switcher */}
      <header className="pb-5 border-b border-slate-200 dark:border-slate-800 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1.5 max-w-2xl">
          <h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-50 [text-wrap:balance]">
            预测时间线
          </h1>
          {timeline ? (
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
              <span>
                基准日{' '}
                <strong className="font-mono tabular-nums font-semibold text-slate-700 dark:text-slate-200">
                  {timeline.asOf}
                </strong>
              </span>
              <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
                ·
              </span>
              <span className="font-mono tabular-nums">{timeline.coveredLeaders} 位人物</span>
              <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
                ·
              </span>
              <span className="font-mono tabular-nums">{timeline.reviewedViewpoints} 条语料</span>
              <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
                ·
              </span>
              <details className="inline group">
                <summary className="inline-flex items-center gap-0.5 cursor-pointer text-blue-700 dark:text-blue-400 hover:underline list-none">
                  口径说明
                  <ChevronDown className="w-3 h-3 transition-transform group-open:rotate-180" />
                </summary>
                <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400 max-w-2xl">
                  回看区间 {timeline.lookbackStart} 至 {timeline.asOf}（北京时间）。{FORECAST_METHOD}
                </p>
              </details>
            </div>
          ) : (
            <p className="text-sm text-slate-500 dark:text-slate-400">
              按目标落点将全球科技、商业与学术领袖的公开预测映射到未来十年时间刻度与到期复盘台。
            </p>
          )}
        </div>

        {/* 3-Perspective Segmented Switcher */}
        {timeline && (
          <div
            className="inline-flex max-w-full overflow-x-auto items-center self-start lg:self-auto rounded-lg border border-slate-200 bg-slate-100 p-1 dark:border-slate-800 dark:bg-slate-900 shrink-0"
            role="tablist"
            aria-label="预测视角切换"
          >
            <button
              type="button"
              role="tab"
              aria-selected={perspective === 'future'}
              disabled={synthesizing}
              onClick={() => {
                setPerspective('future');
                setVisibleCount(20);
                resetSynthesis();
              }}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                perspective === 'future'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-slate-50'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              未来时间轴{' '}
              <span className="font-mono tabular-nums opacity-70">{allFutureEntries.length}</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={perspective === 'expired'}
              disabled={synthesizing}
              onClick={() => {
                setPerspective('expired');
                setVisibleCount(20);
                resetSynthesis();
              }}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                perspective === 'expired'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-slate-50'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              已到期复盘{' '}
              <span className="font-mono tabular-nums opacity-70">{expiredEntries.length}</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={perspective === 'other'}
              disabled={synthesizing}
              onClick={() => {
                setPerspective('other');
                setVisibleCount(20);
                resetSynthesis();
              }}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                perspective === 'other'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-slate-50'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              开放期限与待核{' '}
              <span className="font-mono tabular-nums opacity-70">{otherTotalCount}</span>
            </button>
          </div>
        )}
      </header>

      {loadError && (
        <div
          role="alert"
          className="p-4 rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 text-xs text-red-700 dark:text-red-300"
        >
          {loadError}
        </div>
      )}

      {!timeline && !loadError && (
        <div className="space-y-4">
          <div className="h-20 rounded-lg bg-white dark:bg-[#11141B] border border-slate-200 dark:border-slate-800 animate-pulse" />
          <div className="h-64 rounded-lg bg-white dark:bg-[#11141B] border border-slate-200 dark:border-slate-800 animate-pulse" />
        </div>
      )}

      {timeline && (
        <>
          {/* Layer 1: Single-Row Connected 8-Step Horizontal Time-Scale Rail (Future Perspective) */}
          {perspective === 'future' && (
            <div
              className="rounded-lg bg-white dark:bg-[#11141B] border border-slate-200 dark:border-slate-800 overflow-hidden"
              role="region"
              aria-label="未来十年时间刻度带"
            >
              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 divide-y lg:divide-y-0 divide-x divide-slate-200 dark:divide-slate-800">
                {filteredWindows.map((window) => {
                  const isSelected = selectedWindow === window.key;
                  const count = window.entries.length;
                  return (
                    <button
                      key={window.key}
                      type="button"
                      disabled={synthesizing}
                      aria-pressed={isSelected}
                      onClick={() => {
                        setSelectedWindow((prev) => (prev === window.key ? 'all' : window.key));
                        setVisibleCount(20);
                        resetSynthesis();
                      }}
                      className={`relative text-left px-3.5 py-3 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-600 ${
                        isSelected
                          ? 'bg-blue-50/70 dark:bg-blue-950/35'
                          : 'hover:bg-slate-50/70 dark:hover:bg-slate-900/50'
                      }`}
                    >
                      <div
                        className={`absolute inset-x-0 top-0 h-0.5 bg-blue-600 dark:bg-blue-400 transition-opacity ${
                          isSelected ? 'opacity-100' : count > 0 ? 'opacity-15' : 'opacity-0'
                        }`}
                      />
                      <div
                        className={`text-xs font-medium whitespace-nowrap truncate ${
                          isSelected
                            ? 'text-blue-800 dark:text-blue-300 font-semibold'
                            : 'text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {SHORT_WINDOW_LABELS[window.key]}
                      </div>
                      <div className="mt-1 flex items-baseline gap-1">
                        <span
                          className={`text-lg font-semibold font-mono tabular-nums ${
                            count === 0
                              ? 'text-slate-300 dark:text-slate-700'
                              : isSelected
                                ? 'text-blue-900 dark:text-blue-200'
                                : 'text-slate-900 dark:text-slate-100'
                          }`}
                        >
                          {count}
                        </span>
                        <span className="text-[11px] text-slate-400">条</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Sub-tab bar ONLY inside "开放期限与待核" */}
          {perspective === 'other' && (
            <div className="flex flex-wrap items-center gap-2">
              {OTHER_ARCHIVE_TABS.map((item) => {
                const count = otherBuckets[item.key].length;
                const active = otherSubTab === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      setOtherSubTab(item.key);
                      setVisibleCount(20);
                    }}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap ${
                      active
                        ? 'border-slate-900 bg-slate-900 text-white dark:border-slate-100 dark:bg-slate-100 dark:text-slate-900'
                        : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11141B] text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-900'
                    }`}
                  >
                    {item.label}{' '}
                    <span className="font-mono tabular-nums opacity-75">{count}</span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Layer 2: Single-Row Compact Filter & Comparison Bar */}
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative flex-1 min-w-[200px] max-w-sm">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                maxLength={MAX_FORECAST_QUERY_LENGTH}
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setVisibleCount(20);
                  resetSynthesis();
                }}
                placeholder="搜索预测主题、关键词、公司或人物…"
                className="w-full h-9 pl-9 pr-3 text-xs rounded-md bg-white dark:bg-[#11141B] border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/25"
              />
            </div>

            <select
              aria-label="筛选领域"
              value={domain}
              disabled={synthesizing}
              onChange={(event) => {
                setDomain(event.target.value);
                setVisibleCount(20);
                resetSynthesis();
              }}
              className="h-9 px-3 text-xs font-medium rounded-md bg-white dark:bg-[#11141B] border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 shrink-0"
            >
              <option value="all">全部领域</option>
              {DOMAIN_TAGS.map((tag) => (
                <option key={tag} value={tag}>
                  {tag}
                </option>
              ))}
            </select>

            <select
              aria-label="筛选人物"
              value={person}
              disabled={synthesizing}
              onChange={(event) => {
                setPerson(event.target.value);
                setComparison('');
                setVisibleCount(20);
                resetSynthesis();
              }}
              className="h-9 px-3 text-xs font-medium rounded-md bg-white dark:bg-[#11141B] border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 max-w-[200px] shrink-0"
            >
              <option value="">全部人物</option>
              {leaders.map((leader) => (
                <option key={leader.id} value={leader.id}>
                  {leader.nameCn ? `${leader.nameCn} · ${leader.name}` : leader.name}
                </option>
              ))}
            </select>

            {person && (
              <select
                aria-label="对照人物"
                value={comparison}
                disabled={synthesizing}
                onChange={(event) => {
                  setComparison(event.target.value);
                  setVisibleCount(20);
                  resetSynthesis();
                }}
                className="h-9 px-3 text-xs font-medium rounded-md bg-white dark:bg-[#11141B] border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 max-w-[200px] shrink-0"
              >
                <option value="">+ 对照人物</option>
                {leaders
                  .filter((leader) => leader.id !== person)
                  .map((leader) => (
                    <option key={leader.id} value={leader.id}>
                      {leader.nameCn ? `${leader.nameCn} · ${leader.name}` : leader.name}
                    </option>
                  ))}
              </select>
            )}

            {comparison && (
              <button
                type="button"
                onClick={() => onStartPkPair(person, comparison, domain)}
                className="h-9 px-3 inline-flex items-center gap-1.5 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#11141B] text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
              >
                <Scale className="w-3.5 h-3.5" />
                双人观点 PK
              </button>
            )}

            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="h-9 px-2.5 inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 whitespace-nowrap shrink-0"
              >
                <X className="w-3.5 h-3.5" />
                重置筛选
              </button>
            )}
          </div>

          {/* Layer 3: Active Window Context Header + Synthesis + Clean Unified Forecast List */}
          <section aria-label="预测记录" className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-0.5">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm font-semibold text-slate-900 dark:text-slate-100">
                  <span>
                    {perspective === 'future'
                      ? activeWindow
                        ? activeWindow.label
                        : '全部未来十年预测'
                      : perspective === 'expired'
                        ? '已到期预测复盘台'
                        : activeOtherMeta.label}
                  </span>
                  <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
                    ·
                  </span>
                  <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400 font-normal text-xs">
                    共 {rows.length} 条
                  </span>
                  {activeWindow && (
                    <>
                      <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
                        ·
                      </span>
                      <span className="font-mono tabular-nums text-xs font-normal text-slate-500 dark:text-slate-400">
                        {activeWindow.from} 至 {activeWindow.through}
                      </span>
                    </>
                  )}
                </div>

                {perspective === 'expired' && (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    AI 可以检索公开进展并提供线索；结论须人工核对后才会更新。
                  </p>
                )}
                {perspective === 'expired' && (
                  <label className="inline-flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                    <input type="checkbox" checked={dueOnly} onChange={(event) => {
                      setDueOnly(event.target.checked);
                      setVisibleCount(20);
                    }} />
                    仅看待核验 · {expiredEntries.filter((entry) => !settledForecastOutcome(entry.progress?.label)).length} 条
                  </label>
                )}
                {perspective === 'other' && (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {activeOtherMeta.description}
                  </p>
                )}
              </div>

              {activeWindow && rows.length > 1 && (
                <button
                  type="button"
                  disabled={synthesizing}
                  onClick={() => void generateSynthesis(activeWindow.key)}
                  className="inline-flex items-center gap-1.5 h-8 px-3 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#11141B] text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 whitespace-nowrap shrink-0"
                >
                  {synthesizing ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                  )}
                  {synthesizing ? '正在提炼共识与分歧…' : '提炼该窗口共识与分歧'}
                </button>
              )}
            </div>

            {synthesisError && (
              <p role="alert" className="text-xs text-red-700 dark:text-red-300">
                {synthesisError}
              </p>
            )}

            {/* Consensus & Divergence Panel (single hairline-divided surface) */}
            {synthesis && (
              <div className="rounded-lg bg-slate-50/70 dark:bg-slate-900/40 border border-slate-200 dark:border-slate-800 grid sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 dark:divide-slate-800">
                {(['consensus', 'divergence'] as const).map((key) => (
                  <section key={key} className="p-4 space-y-2 text-xs">
                    <h3 className="font-semibold text-slate-900 dark:text-slate-100">
                      {key === 'consensus' ? '窗口核心共识' : '窗口关键分歧'}
                    </h3>
                    {synthesis[key].length === 0 ? (
                      <p className="text-slate-500 dark:text-slate-400">暂无可归纳的观点。</p>
                    ) : (
                      <div className="space-y-2 text-slate-700 dark:text-slate-300 leading-relaxed">
                        {synthesis[key].map((point, index) => (
                          <p key={index}>
                            {point.text}{' '}
                            {point.citations.map((citation) => {
                              const entry = rows.find(
                                (row) => row.viewpoint.id === citation.viewpointId
                              );
                              return (
                                entry && (
                                  <button
                                    type="button"
                                    key={citation.viewpointId}
                                    className="mr-2 font-medium text-blue-700 hover:underline dark:text-blue-400"
                                    onClick={() => onSelectEvidence(entry.viewpoint)}
                                  >
                                    @{citation.leaderName}
                                  </button>
                                )
                              );
                            })}
                          </p>
                        ))}
                      </div>
                    )}
                  </section>
                ))}
              </div>
            )}

            {/* Unified Hairline-Divided Forecast List */}
            {rows.length === 0 ? (
              <div className="py-16 text-center rounded-lg bg-white dark:bg-[#11141B] border border-slate-200 dark:border-slate-800 space-y-3">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  当前筛选条件下暂无公开预测记录。
                </p>
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="px-3.5 py-1.5 text-xs font-medium rounded-md bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900"
                  >
                    清空筛选
                  </button>
                )}
              </div>
            ) : (
              <div className="rounded-lg bg-white dark:bg-[#11141B] border border-slate-200 dark:border-slate-800 divide-y divide-slate-200/80 dark:divide-slate-800 overflow-hidden">
                {rows.slice(0, visibleCount).map((entry) => (
                  <ForecastEntryCard
                    key={entry.viewpoint.id}
                    entry={entry}
                    asOf={timeline.asOf}
                    onSelectEvidence={onSelectEvidence}
                    onOpenLeader={onOpenLeader}
                    onVerify={handleVerifyEntry}
                    verificationBusy={verifyingId !== null}
                    verifying={verifyingId === entry.viewpoint.id}
                    verifyNotice={verifyNotices[entry.viewpoint.id]}
                  />
                ))}
              </div>
            )}

            {visibleCount < rows.length && (
              <div className="flex justify-center pt-1">
                <button
                  type="button"
                  onClick={() => setVisibleCount((count) => count + 20)}
                  className="px-4 py-2 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11141B] text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-900 font-mono tabular-nums"
                >
                  展开更多（已显示 {visibleCount} / {rows.length} 条）
                </button>
              </div>
            )}
          </section>
        </>
      )}
    </section>
  );
}
