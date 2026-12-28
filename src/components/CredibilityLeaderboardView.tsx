import React, { useEffect, useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  ExternalLink,
  FileSearch,
  Search,
  UserRound,
} from 'lucide-react';
import { apiGet, getCachedApiGet } from '../lib/api.ts';
import { compareCredibilityRates, MIN_CREDIBILITY_SAMPLE } from '../lib/credibility.ts';
import { matchesLeaderQuery } from '../lib/leaderSearch.ts';
import { localizeDomain, useLanguage } from '../context/LanguageContext.tsx';
import type {
  CredibilityLeaderboardResponse,
  LeaderCredibilityEntry,
  ViewpointRecord,
} from '../types/research.ts';
import { LeaderAvatar } from './LeaderAvatar.tsx';

interface CredibilityLeaderboardViewProps {
  onSelectEvidence: (vp: ViewpointRecord) => void;
  onOpenLeader: (leaderId: string) => void;
}

type SortKey = 'accuracy' | 'reviewed' | 'delay' | 'upcoming';
type FilterMode = 'all' | 'ranked' | 'reviewed' | 'misses';

const LEADERBOARD_URL = '/api/leaderboard/credibility';

export function CredibilityLeaderboardView({
  onSelectEvidence,
  onOpenLeader,
}: CredibilityLeaderboardViewProps) {
  const { lang, t } = useLanguage();
  const initialCached = getCachedApiGet<CredibilityLeaderboardResponse>(LEADERBOARD_URL);
  const [data, setData] = useState<CredibilityLeaderboardResponse | null>(
    () => initialCached ?? null
  );
  const [loading, setLoading] = useState<boolean>(() => !initialCached);
  const [error, setError] = useState<string | null>(null);

  const [sortBy, setSortBy] = useState<SortKey>('accuracy');
  const [category, setCategory] = useState<string>('all');
  const [filterMode, setFilterMode] = useState<FilterMode>('all');
  const [search, setSearch] = useState<string>('');
  const [expandedIds, setExpandedIds] = useState<Set<string>>(() => new Set());

  useEffect(() => {
    let active = true;
    const cached = getCachedApiGet<CredibilityLeaderboardResponse>(LEADERBOARD_URL);
    if (cached) {
      setData(cached);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    apiGet<CredibilityLeaderboardResponse>(LEADERBOARD_URL)
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : '加载预测信用榜失败');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const categories = useMemo(() => {
    if (!data) return [];
    const set = new Set<string>();
    for (const e of data.entries) {
      if (e.leader.category) set.add(e.leader.category);
    }
    return Array.from(set);
  }, [data]);

  const rankedLeaderCount = useMemo(() => {
    if (!data) return 0;
    return data.entries.filter((e) => e.totalReviewed >= MIN_CREDIBILITY_SAMPLE).length;
  }, [data]);

  const filteredEntries = useMemo(() => {
    if (!data) return [];
    const q = search.trim();
    const list = data.entries.filter((entry) => {
      if (filterMode === 'ranked' && entry.totalReviewed < MIN_CREDIBILITY_SAMPLE) return false;
      if (filterMode === 'reviewed' && entry.totalReviewed === 0) return false;
      if (filterMode === 'misses' && entry.delayed === 0 && entry.falsified === 0) return false;
      if (category !== 'all' && entry.leader.category !== category) return false;
      if (q && !matchesLeaderQuery(entry.leader, q)) return false;
      return true;
    });

    const sorted = [...list];
    sorted.sort((a, b) => {
      if (sortBy === 'accuracy') return compareCredibilityRates(a, b, 'accuracyRate');
      if (sortBy === 'reviewed') {
        return (
          b.totalReviewed - a.totalReviewed ||
          (b.accuracyRate ?? -1) - (a.accuracyRate ?? -1) ||
          b.totalPredictions - a.totalPredictions
        );
      }
      if (sortBy === 'delay') return compareCredibilityRates(a, b, 'delayRate');
      return b.upcomingCount - a.upcomingCount || b.totalPredictions - a.totalPredictions;
    });
    return sorted;
  }, [data, search, category, filterMode, sortBy]);

  const expandableVisibleIds = useMemo(
    () => filteredEntries.filter((e) => e.reviewedItems.length > 0).map((e) => e.leader.id),
    [filteredEntries]
  );

  const allVisibleExpanded =
    expandableVisibleIds.length > 0 && expandableVisibleIds.every((id) => expandedIds.has(id));

  const toggleExpandAll = () => {
    setExpandedIds((prev) => {
      if (allVisibleExpanded) {
        const next = new Set(prev);
        for (const id of expandableVisibleIds) next.delete(id);
        return next;
      }
      const next = new Set(prev);
      for (const id of expandableVisibleIds) next.add(id);
      return next;
    });
  };

  const toggleExpand = (leaderId: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(leaderId)) next.delete(leaderId);
      else next.add(leaderId);
      return next;
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
        <div className="space-y-1 max-w-2xl">
          <h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-50 [text-wrap:balance]">
            {t('预测信用榜', 'Prediction Credibility Leaderboard')}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {t(
              '基于可溯源的到期预测与公开核验证据，量化每位大佬的历史兑现率、延期率与活跃预测密度。无复盘样本不打虚构分。',
              'Auditable track records computed strictly from verified forecast outcomes with public evidence.'
            )}
          </p>
        </div>

        {data && (
          <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400 whitespace-nowrap">
            {t('复盘基准日 ', 'As of ')}
            {data.asOf}
          </span>
        )}
      </div>

      {/* Summary Strip */}
      {data && (
        <div className="rounded-lg bg-white dark:bg-[#11141B] border border-slate-200 dark:border-slate-800 grid grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 dark:divide-slate-800">
          <div className="px-5 py-3.5">
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {t('已核验预测总数', 'Verified Predictions')}
            </p>
            <p className="mt-1 text-xl font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-50">
              {data.summary.totalReviewedPredictions}
            </p>
          </div>
          <div className="px-5 py-3.5">
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {t('已兑现 / 部分兑现', 'Fulfilled / Partial')}
            </p>
            <p className="mt-1 text-xl font-semibold font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
              {data.summary.totalFulfilled}
              <span className="text-sm font-normal text-slate-400">
                {' '}
                / {data.summary.totalPartiallyMet}
              </span>
            </p>
          </div>
          <div className="px-5 py-3.5">
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {t('已延期 / 已证伪', 'Delayed / Falsified')}
            </p>
            <p className="mt-1 text-xl font-semibold font-mono tabular-nums text-amber-700 dark:text-amber-400">
              {data.summary.totalDelayed}
              <span className="text-sm font-normal text-slate-400">
                {' '}
                / {data.summary.totalFalsified}
              </span>
            </p>
          </div>
          <div className="px-5 py-3.5">
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {t(`正式上榜 (≥${MIN_CREDIBILITY_SAMPLE}条) / 有复盘人物`, `Ranked (≥${MIN_CREDIBILITY_SAMPLE}) / Tracked`)}
            </p>
            <p className="mt-1 text-xl font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-50">
              {rankedLeaderCount}
              <span className="text-sm font-normal text-slate-400">
                {' '}
                / {data.summary.leadersWithTrackRecord}
              </span>
            </p>
          </div>
        </div>
      )}

      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('检索人物姓名、中文名、公司或别名…', 'Search leaders by name or company...')}
            className="w-full h-9 pl-9 pr-3 text-xs rounded-md bg-white dark:bg-[#11141B] border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/25"
          />
        </div>

        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          aria-label={t('按阵营筛选', 'Filter by category')}
          className="h-9 px-3 text-xs font-medium rounded-md bg-white dark:bg-[#11141B] border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 shrink-0"
        >
          <option value="all">{t('全部阵营', 'All Categories')}</option>
          {categories.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>

        <div
          className="inline-flex max-w-full overflow-x-auto items-center rounded-md border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900 p-0.5 shrink-0"
          role="group"
          aria-label={t('复盘范围筛选', 'Filter coverage')}
        >
          {(
            [
              { key: 'all', label: t('全部', 'All') },
              { key: 'ranked', label: t(`正式上榜(≥${MIN_CREDIBILITY_SAMPLE})`, `Ranked(≥${MIN_CREDIBILITY_SAMPLE})`) },
              { key: 'reviewed', label: t('有复盘', 'Reviewed') },
              { key: 'misses', label: t('含延期/证伪', 'Delayed/False') },
            ] as const
          ).map((opt) => (
            <button
              key={opt.key}
              type="button"
              onClick={() => setFilterMode(opt.key)}
              className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                filterMode === opt.key
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 shadow-2xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div
          className="inline-flex max-w-full overflow-x-auto items-center rounded-md border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900 p-0.5 shrink-0"
          role="group"
          aria-label={t('排序方式', 'Sort leaderboard')}
        >
          {(
            [
              { key: 'accuracy', label: t('按兑现率', 'Accuracy') },
              { key: 'reviewed', label: t('按已复盘', 'Reviewed') },
              { key: 'delay', label: t('按延期率', 'Delay Rate') },
              { key: 'upcoming', label: t('待兑现数', 'Upcoming') },
            ] as const
          ).map((opt) => (
            <button
              key={opt.key}
              type="button"
              onClick={() => setSortBy(opt.key)}
              className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                sortBy === opt.key
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 shadow-2xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {expandableVisibleIds.length > 0 && (
          <button
            type="button"
            onClick={toggleExpandAll}
            className="h-9 px-3 text-xs font-medium rounded-md border bg-white dark:bg-[#11141B] border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
          >
            {allVisibleExpanded ? t('收起明细', 'Collapse All') : t('展开全部明细', 'Expand All')}
          </button>
        )}
      </div>

      {/* Error */}
      {error && (
        <div className="p-4 rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 text-xs text-red-700 dark:text-red-300">
          {error}
        </div>
      )}

      {/* Main Hairline Data Table */}
      {loading ? (
        <div className="rounded-lg bg-white dark:bg-[#11141B] border border-slate-200 dark:border-slate-800 divide-y divide-slate-200 dark:divide-slate-800">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="px-5 py-4 flex items-center justify-between animate-pulse">
              <div className="h-4 bg-slate-100 dark:bg-slate-800 rounded w-1/3" />
              <div className="h-4 bg-slate-100 dark:bg-slate-800 rounded w-1/4" />
            </div>
          ))}
        </div>
      ) : (
        <div className="rounded-lg bg-white dark:bg-[#11141B] border border-slate-200 dark:border-slate-800 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40 text-[11px] text-slate-500 dark:text-slate-400">
                  <th className="py-2.5 pl-4 pr-3 text-left font-medium w-8">#</th>
                  <th className="py-2.5 px-3 text-left font-medium">{t('人物 / 机构', 'Leader')}</th>
                  <th className="py-2.5 px-3 text-right font-medium">{t('兑现率 / 分布', 'Accuracy')}</th>
                  <th className="py-2.5 px-3 text-right font-medium">{t('已复盘', 'Reviewed')}</th>
                  <th className="py-2.5 px-3 text-right font-medium">{t('兑现', 'Met')}</th>
                  <th className="py-2.5 px-3 text-right font-medium">{t('部分', 'Part')}</th>
                  <th className="py-2.5 px-3 text-right font-medium">{t('延期', 'Delay')}</th>
                  <th className="py-2.5 px-3 text-right font-medium">{t('证伪', 'False')}</th>
                  <th className="py-2.5 px-3 text-right font-medium">{t('待兑现', 'Upcoming')}</th>
                  <th className="py-2.5 pl-3 pr-4 text-right font-medium">{t('操作', 'Action')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/80 dark:divide-slate-800">
                {filteredEntries.map((entry: LeaderCredibilityEntry, idx: number) => {
                  const eligibleForRanking = entry.totalReviewed >= MIN_CREDIBILITY_SAMPLE;
                  const isExpanded = expandedIds.has(entry.leader.id);
                  const hasEvidence = entry.reviewedItems.length > 0;
                  const total = entry.totalReviewed || 1;
                  return (
                    <React.Fragment key={entry.leader.id}>
                      <tr className="hover:bg-slate-50/60 dark:hover:bg-slate-900/35 transition-colors">
                        <td className="py-3 pl-4 pr-3 font-mono tabular-nums text-slate-400">
                          {eligibleForRanking && (sortBy === 'accuracy' || sortBy === 'delay') ? (
                            <span className="font-semibold text-slate-700 dark:text-slate-200">
                              {idx + 1}
                            </span>
                          ) : (
                            '—'
                          )}
                        </td>
                        <td className="py-3 px-3">
                          <div className="flex items-center gap-2.5 min-w-[200px]">
                            <button
                              type="button"
                              disabled={!hasEvidence}
                              onClick={() => hasEvidence && toggleExpand(entry.leader.id)}
                              className={`p-0.5 text-slate-400 ${
                                hasEvidence
                                  ? 'hover:text-slate-800 dark:hover:text-slate-100'
                                  : 'opacity-25 cursor-default'
                              }`}
                              aria-label={t('展开复盘明细', 'Toggle verified details')}
                            >
                              {isExpanded ? (
                                <ChevronDown className="w-3.5 h-3.5" />
                              ) : (
                                <ChevronRight className="w-3.5 h-3.5" />
                              )}
                            </button>
                            <LeaderAvatar
                              initials={entry.leader.avatarInitials}
                              tone={entry.leader.avatarTone}
                              name={entry.leader.name}
                              avatarUrl={entry.leader.avatarUrl}
                              size="xs"
                            />
                            <div className="min-w-0">
                              <button
                                type="button"
                                onClick={() =>
                                  hasEvidence
                                    ? toggleExpand(entry.leader.id)
                                    : onOpenLeader(entry.leader.id)
                                }
                                className="font-semibold text-slate-900 dark:text-slate-100 hover:underline truncate block text-left"
                              >
                                {entry.leader.nameCn
                                  ? `${entry.leader.nameCn} · ${entry.leader.name}`
                                  : entry.leader.name}
                              </button>
                              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                                {entry.leader.company} · {entry.leader.category}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="py-3 px-3 text-right font-mono tabular-nums whitespace-nowrap">
                          <div className="inline-flex flex-col items-end gap-1">
                            {entry.accuracyRate !== null ? (
                              <span
                                className={`font-semibold ${
                                  entry.accuracyRate >= 70
                                    ? 'text-emerald-700 dark:text-emerald-400'
                                    : entry.accuracyRate >= 40
                                      ? 'text-amber-700 dark:text-amber-400'
                                      : 'text-red-700 dark:text-red-400'
                                }`}
                              >
                                {entry.accuracyRate}%
                              </span>
                            ) : (
                              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                                {entry.totalReviewed > 0
                                  ? t(
                                      `样本不足 (${entry.totalReviewed}/${MIN_CREDIBILITY_SAMPLE})`,
                                      `Small (${entry.totalReviewed}/${MIN_CREDIBILITY_SAMPLE})`
                                    )
                                  : '—'}
                              </span>
                            )}
                            {entry.totalReviewed > 0 && (
                              <div
                                className="w-16 h-1 rounded-full overflow-hidden bg-slate-100 dark:bg-slate-800 flex"
                                title={t(
                                  `兑现 ${entry.fulfilled} · 部分 ${entry.partiallyMet} · 延期 ${entry.delayed} · 证伪 ${entry.falsified}`,
                                  `Met ${entry.fulfilled} · Partial ${entry.partiallyMet} · Delayed ${entry.delayed} · Falsified ${entry.falsified}`
                                )}
                              >
                                {entry.fulfilled > 0 && (
                                  <span
                                    className="bg-emerald-500 dark:bg-emerald-400 h-full"
                                    style={{ width: `${(entry.fulfilled / total) * 100}%` }}
                                  />
                                )}
                                {entry.partiallyMet > 0 && (
                                  <span
                                    className="bg-slate-400 dark:bg-slate-500 h-full"
                                    style={{ width: `${(entry.partiallyMet / total) * 100}%` }}
                                  />
                                )}
                                {entry.delayed > 0 && (
                                  <span
                                    className="bg-amber-500 dark:bg-amber-400 h-full"
                                    style={{ width: `${(entry.delayed / total) * 100}%` }}
                                  />
                                )}
                                {entry.falsified > 0 && (
                                  <span
                                    className="bg-red-500 dark:bg-red-400 h-full"
                                    style={{ width: `${(entry.falsified / total) * 100}%` }}
                                  />
                                )}
                              </div>
                            )}
                          </div>
                        </td>

                        <td className="py-3 px-3 text-right font-mono tabular-nums font-medium text-slate-900 dark:text-slate-100">
                          {entry.totalReviewed}
                        </td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
                          {entry.fulfilled || '—'}
                        </td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-600 dark:text-slate-300">
                          {entry.partiallyMet || '—'}
                        </td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums text-amber-700 dark:text-amber-400">
                          {entry.delayed || '—'}
                        </td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums text-red-700 dark:text-red-400">
                          {entry.falsified || '—'}
                        </td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-600 dark:text-slate-400">
                          {entry.upcomingCount}
                          {entry.overdueUnverified > 0 && (
                            <span
                              title={t(
                                `另有 ${entry.overdueUnverified} 条已过目标期、待核验预测`,
                                `${entry.overdueUnverified} overdue unverified predictions`
                              )}
                              className="text-amber-700 dark:text-amber-400 ml-1 cursor-help"
                            >
                              (+{entry.overdueUnverified})
                            </span>
                          )}
                        </td>
                        <td className="py-3 pl-3 pr-4 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => onOpenLeader(entry.leader.id)}
                            className="inline-flex items-center gap-1 text-slate-500 dark:text-slate-400 hover:text-blue-700 dark:hover:text-blue-400"
                          >
                            <UserRound className="w-3.5 h-3.5" />
                            {t('档案', 'Profile')}
                          </button>
                        </td>
                      </tr>

                      {/* Expanded Audited Track Record Evidence */}
                      {isExpanded && hasEvidence && (
                        <tr className="bg-slate-50/70 dark:bg-slate-900/40">
                          <td colSpan={10} className="px-6 py-3.5">
                            <div className="space-y-2.5">
                              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                                {t(
                                  `已核验复盘记录（${entry.reviewedItems.length} 条）`,
                                  `Verified Track Record (${entry.reviewedItems.length})`
                                )}
                              </p>
                              <div className="divide-y divide-slate-200/80 dark:divide-slate-800">
                                {entry.reviewedItems.map((item) => {
                                  const statusTone =
                                    item.statusLabel === '已兑现' ||
                                    item.statusLabel.includes('已宣布达成')
                                      ? 'text-emerald-700 dark:text-emerald-400'
                                      : item.statusLabel === '部分兑现' ||
                                          item.statusLabel.includes('已确认') ||
                                          item.statusLabel.includes('已有公开案例')
                                        ? 'text-slate-700 dark:text-slate-300'
                                        : item.statusLabel === '已延期'
                                          ? 'text-amber-700 dark:text-amber-400'
                                          : 'text-red-700 dark:text-red-400';
                                  const spokenDate =
                                    item.viewpoint.sourcePublishedDate ??
                                    item.viewpoint.publishedAt?.slice(0, 10);
                                  return (
                                    <div
                                      key={item.viewpoint.id}
                                      className="py-2 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-start justify-between gap-2"
                                    >
                                      <div className="min-w-0 space-y-1">
                                        <div className="flex flex-wrap items-center gap-x-2 text-[11px]">
                                          <span className={`font-semibold ${statusTone}`}>
                                            {item.statusLabel}
                                          </span>
                                          {spokenDate && (
                                            <>
                                              <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
                                                ·
                                              </span>
                                              <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                                                {t('原话 ', 'Spoken ')}
                                                {spokenDate}
                                              </span>
                                            </>
                                          )}
                                          <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
                                            ·
                                          </span>
                                          <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                                            {t('核验 ', 'Verified ')}
                                            {item.date}
                                          </span>
                                          <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
                                            ·
                                          </span>
                                          <span className="text-slate-500 dark:text-slate-400">
                                            {localizeDomain(item.viewpoint.domainTag, lang)}
                                          </span>
                                        </div>
                                        <button
                                          type="button"
                                          onClick={() => onSelectEvidence(item.viewpoint)}
                                          className="text-left text-xs font-medium text-slate-900 dark:text-slate-100 hover:text-blue-700 dark:hover:text-blue-400"
                                        >
                                          {item.viewpoint.summary}
                                        </button>
                                        <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">
                                          {item.note}
                                        </p>
                                      </div>
                                      <div className="flex items-center gap-3 shrink-0 text-[11px]">
                                        <button
                                          type="button"
                                          onClick={() => onSelectEvidence(item.viewpoint)}
                                          className="inline-flex items-center gap-1 text-blue-700 dark:text-blue-400 hover:underline whitespace-nowrap"
                                        >
                                          <FileSearch className="w-3 h-3" />
                                          {t('原声证据', 'Evidence')}
                                        </button>
                                        {item.url && (
                                          <a
                                            href={item.url}
                                            target="_blank"
                                            rel="noreferrer"
                                            className="inline-flex items-center gap-1 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 whitespace-nowrap"
                                          >
                                            {t('核验出处', 'Source')}
                                            <ExternalLink className="w-3 h-3" />
                                          </a>
                                        )}
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
                {filteredEntries.length === 0 && (
                  <tr>
                    <td
                      colSpan={10}
                      className="py-12 text-center text-xs text-slate-500 dark:text-slate-400"
                    >
                      {t('当前筛选条件下暂无匹配人物。', 'No leaders match your current filter.')}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="px-5 py-2.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/30 text-[11px] text-slate-500 dark:text-slate-400">
            {t(
              `兑现率 =（已兑现 + 0.5 × 部分兑现）÷ 已复盘总数；延期率 = 已延期 ÷ 已复盘总数。仅统计附公开佐证的确认结论，阶段性进展不计。已复盘不足 ${MIN_CREDIBILITY_SAMPLE} 条只展示明细，不展示比例或排名。`,
              `Accuracy = (Fulfilled + 0.5 × Partial) / Reviewed. Only confirmed outcomes with public evidence count. Fewer than ${MIN_CREDIBILITY_SAMPLE} reviews: details only, no rates or rank.`
            )}
          </div>
        </div>
      )}
    </div>
  );
}
