import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  BellPlus,
  BookMarked,
  Grid2x2,
  Newspaper,
  Scale,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { matchesLeaderQuery } from '../lib/leaderSearch.ts';
import { useLanguage } from '../context/LanguageContext.tsx';
import type { LeaderRecord } from '../types/research.ts';
import { LeaderAvatar } from './LeaderAvatar.tsx';
import { WorkspaceDialog } from './WorkspaceDialog.tsx';

interface CommandPaletteModalProps {
  open: boolean;
  leaders: LeaderRecord[];
  onClose: () => void;
  onOpenLeader: (leaderId: string) => void;
  onNavigateTab: (tab: 'matrix' | 'credibility' | 'topics' | 'notebooks') => void;
  onAskRag: (question: string) => void;
  onOpenPk: () => void;
  onOpenBriefing: () => void;
}

export function CommandPaletteModal({
  open,
  leaders,
  onClose,
  onOpenLeader,
  onNavigateTab,
  onAskRag,
  onOpenPk,
  onOpenBriefing,
}: CommandPaletteModalProps) {
  const { t } = useLanguage();
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) {
      setQuery('');
      return;
    }
    window.requestAnimationFrame(() => inputRef.current?.focus());
  }, [open]);

  const trimmed = query.trim();

  const matchedLeaders = useMemo(() => {
    if (!trimmed) return leaders.slice(0, 6);
    return leaders.filter((l) => matchesLeaderQuery(l, trimmed)).slice(0, 8);
  }, [leaders, trimmed]);

  const quickActions = useMemo(() => {
    const all = [
      {
        id: 'pk',
        label: t('双人 PK 对比', 'Dual Leader PK'),
        keywords: 'pk compare 对比 双人',
        icon: Scale,
        run: onOpenPk,
      },
      {
        id: 'briefing',
        label: t('今日 3 分钟早报', 'Daily 3-Minute Briefing'),
        keywords: 'briefing 早报 今日 summary',
        icon: Newspaper,
        run: onOpenBriefing,
      },
      {
        id: 'matrix',
        label: t('预测时间轴', 'Forecast Timeline'),
        keywords: 'matrix forecast timeline 预测 时间轴',
        icon: Grid2x2,
        run: () => onNavigateTab('matrix'),
      },
      {
        id: 'credibility',
        label: t('信用榜单', 'Credibility Leaderboard'),
        keywords: 'credibility accuracy 信用 兑现 榜单',
        icon: Award,
        run: () => onNavigateTab('credibility'),
      },
      {
        id: 'topics',
        label: t('话题追踪', 'Topic Watch'),
        keywords: 'topics watch 话题 追踪',
        icon: BellPlus,
        run: () => onNavigateTab('topics'),
      },
      {
        id: 'notebooks',
        label: t('个人研报本', 'Thesis Notebooks'),
        keywords: 'notebooks memo 研报 笔记 收藏',
        icon: BookMarked,
        run: () => onNavigateTab('notebooks'),
      },
    ];
    if (!trimmed) return all;
    const q = trimmed.toLowerCase();
    return all.filter(
      (action) =>
        action.label.toLowerCase().includes(q) || action.keywords.toLowerCase().includes(q)
    );
  }, [t, trimmed, onOpenPk, onOpenBriefing, onNavigateTab]);

  if (!open) return null;

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== 'Enter') return;
    if (matchedLeaders.length > 0 && trimmed.length > 0) {
      event.preventDefault();
      onClose();
      onOpenLeader(matchedLeaders[0].id);
    } else if (trimmed.length >= 2) {
      event.preventDefault();
      onClose();
      onAskRag(trimmed);
    }
  };

  return (
    <WorkspaceDialog
      label={t('快捷搜索与跳转', 'Quick Search & Jump')}
      className="items-start justify-center p-4 pt-16 sm:pt-24"
      onClose={onClose}
    >
      <div
        className="w-full max-w-xl max-h-[80dvh] flex flex-col rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11141B] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search Input Header */}
        <div className="flex items-center gap-2.5 px-4 py-3 border-b border-slate-200 dark:border-slate-800 shrink-0">
          <Search className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={t(
              '搜索人物、跳转功能，或输入问题直接问 AI…',
              'Search leaders, jump to views, or ask AI...'
            )}
            className="flex-1 min-w-0 bg-transparent text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="p-1 rounded text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
              aria-label={t('清空输入', 'Clear search')}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
          <kbd className="hidden sm:inline-flex px-1.5 py-0.5 text-[10px] font-mono text-slate-400 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded">
            Esc
          </kbd>
        </div>

        {/* Scrollable Results */}
        <div className="flex-1 overflow-y-auto overscroll-contain p-2 space-y-3">
          {trimmed.length >= 2 && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onAskRag(trimmed);
              }}
              className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg bg-blue-50/80 hover:bg-blue-100/80 dark:bg-blue-950/40 dark:hover:bg-blue-950/70 text-left transition-colors"
            >
              <Sparkles className="w-4 h-4 text-blue-700 dark:text-blue-400 shrink-0" aria-hidden="true" />
              <span className="text-xs font-medium text-blue-800 dark:text-blue-200 truncate">
                {t(`用跨大佬 AI 问答检索「${trimmed}」`, `Ask AI Leaders about "${trimmed}"`)}
              </span>
            </button>
          )}

          {matchedLeaders.length > 0 && (
            <div className="space-y-0.5">
              <p className="px-2.5 py-1 text-[10px] font-medium uppercase tracking-wider text-slate-400 dark:text-slate-500">
                {trimmed ? t('匹配人物', 'Matching Leaders') : t('精选人物', 'Featured Leaders')}
              </p>
              {matchedLeaders.map((leader) => (
                <button
                  key={leader.id}
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenLeader(leader.id);
                  }}
                  className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-left hover:bg-slate-100 dark:hover:bg-slate-800/80 transition-colors"
                >
                  <LeaderAvatar
                    name={leader.name}
                    avatarUrl={leader.avatarUrl}
                    initials={leader.avatarInitials}
                    tone={leader.avatarTone}
                    size="xs"
                  />
                  <span className="text-xs font-medium text-slate-900 dark:text-slate-100 truncate">
                    {leader.nameCn ? `${leader.nameCn} · ${leader.name}` : leader.name}
                  </span>
                  <span className="ml-auto text-[11px] text-slate-400 dark:text-slate-500 truncate max-w-[40%]">
                    {leader.company}
                  </span>
                </button>
              ))}
            </div>
          )}

          {quickActions.length > 0 && (
            <div className="space-y-0.5">
              <p className="px-2.5 py-1 text-[10px] font-medium uppercase tracking-wider text-slate-400 dark:text-slate-500">
                {t('快捷操作', 'Quick Actions')}
              </p>
              {quickActions.map((action) => {
                const Icon = action.icon;
                return (
                  <button
                    key={action.id}
                    type="button"
                    onClick={() => {
                      onClose();
                      action.run();
                    }}
                    className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-left text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/80 transition-colors"
                  >
                    <Icon className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
                    <span>{action.label}</span>
                  </button>
                );
              })}
            </div>
          )}

          {trimmed.length > 0 && matchedLeaders.length === 0 && quickActions.length === 0 && trimmed.length < 2 && (
            <p className="py-6 text-center text-xs text-slate-400 dark:text-slate-500">
              {t('未找到匹配人物或快捷操作', 'No matching leaders or actions')}
            </p>
          )}
        </div>
      </div>
    </WorkspaceDialog>
  );
}
