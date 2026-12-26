import { useEffect, useState } from 'react';
import type { CrawlLogDayOverview } from '../lib/crawlLogDay.ts';

function openAnomaly(id?: string) {
  const detail = id ? document.getElementById(id) : null;
  if (!(detail instanceof HTMLDetailsElement)) return false;
  detail.open = true;
  detail.querySelector('summary')?.focus({ preventScroll: true });
  detail.scrollIntoView({ block: 'start' });
  return true;
}

export function CrawlLogOverview({ overview, pageOverview, page, settled, onPage, outputLabel, countLabel, firstAnomalyId }: {
  overview?: CrawlLogDayOverview;
  pageOverview: CrawlLogDayOverview;
  page: number;
  settled: boolean;
  onPage(page: number): void;
  outputLabel: string;
  countLabel?: (count: number) => string;
  firstAnomalyId?: string;
}) {
  const [jumpTo, setJumpTo] = useState<number>();
  const [notice, setNotice] = useState('');
  const summary = overview ?? pageOverview;
  const title = overview ? '当日' : '当页';
  const anomalyPage = overview ? overview.firstAnomalyPage : firstAnomalyId ? page : null;

  useEffect(() => {
    if (jumpTo === undefined || !settled) return;
    if (jumpTo === page && !openAnomaly(firstAnomalyId)) setNotice('未能定位异常明细。记录可能已更新，请刷新日志再试。');
    setJumpTo(undefined);
  }, [firstAnomalyId, jumpTo, page, settled]);

  function jump() {
    if (anomalyPage === null) return;
    setNotice('');
    if (anomalyPage === page) {
      if (!openAnomaly(firstAnomalyId)) setNotice('暂未能打开异常明细，请刷新日志再试。');
    } else {
      setJumpTo(anomalyPage);
      onPage(anomalyPage);
    }
  }

  return <>
    {summary.count > 0 && <div role="group" aria-label={`${title}运行概览`} className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-slate-200 bg-slate-50 px-4 py-2.5 text-xs text-slate-700 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-300">
      <strong>{title}概览</strong>
      <span className="tabular-nums">{countLabel ? countLabel(summary.count) : `运行 ${summary.count} 次`}</span>
      <span className={summary.anomalies ? 'font-semibold tabular-nums text-amber-800 dark:text-amber-300' : 'tabular-nums'}>异常 {summary.anomalies} 次</span>
      <span className="tabular-nums">发现 {summary.discovered} 个候选</span>
      <span className="tabular-nums">{outputLabel} {summary.output} 条</span>
      {anomalyPage !== null && <button type="button" className="font-medium text-sky-700 underline underline-offset-2 dark:text-sky-300" onClick={jump}>查看首个异常</button>}
    </div>}
    {notice && <p role="status" className="px-4 py-2 text-xs text-slate-600 dark:text-slate-400">{notice}</p>}
  </>;
}
