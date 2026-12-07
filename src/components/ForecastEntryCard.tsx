import { ExternalLink, Loader2, RefreshCw } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext.tsx';
import { manualPublicSourceUrl, publicEvidenceUrl } from '../lib/sourceEvidence.ts';
import {
  FORECAST_CLAIM_LABELS,
  forecastOrigin,
  forecastResearchInput,
  type ForecastEntry,
} from '../lib/forecastTimeline.ts';
import type { ForecastResearchNotice } from '../lib/format.ts';
import type { ViewpointRecord } from '../types/research.ts';
import { LeaderAvatar } from './LeaderAvatar.tsx';

function progressTextTone(label?: string): string {
  if (!label || label === '结果待核') {
    return 'text-slate-500 dark:text-slate-400';
  }
  if (label.includes('部分') || label.includes('已有')) {
    return 'text-amber-700 dark:text-amber-400';
  }
  if (label.includes('延期')) {
    return 'text-orange-700 dark:text-orange-400';
  }
  if (label.includes('证伪')) {
    return 'text-rose-700 dark:text-rose-400';
  }
  return 'text-emerald-700 dark:text-emerald-400';
}

function timeStateTone(state: string): string {
  if (state === '目标期已过') return 'text-amber-700 dark:text-amber-400';
  if (state === '目标期进行中') return 'text-blue-700 dark:text-blue-400';
  return 'text-slate-400 dark:text-slate-500';
}

export function ForecastEntryCard({
  entry,
  asOf,
  onSelectEvidence,
  onOpenLeader,
  onVerify,
  verificationBusy,
  verifying,
  verifyNotice,
}: {
  entry: ForecastEntry;
  asOf: string;
  onSelectEvidence: (viewpoint: ViewpointRecord) => void;
  onOpenLeader?: (id: string) => void;
  onVerify?: (viewpointId: string) => Promise<void>;
  verificationBusy?: boolean;
  verifying?: boolean;
  verifyNotice?: ForecastResearchNotice;
}) {
  const { t } = useLanguage();
  const { viewpoint, target, claimType, scope, progress } = entry;
  const origin = !manualPublicSourceUrl(viewpoint.source?.sourceUrl)
    ? null
    : target
      ? { label: target.anchorLabel, date: target.anchor }
      : forecastOrigin(viewpoint);
  const timeState = !target
    ? origin
      ? '开放期限'
      : '信源待核'
    : target.endsOn < asOf
      ? '目标期已过'
      : target.startsOn <= asOf
        ? '目标期进行中'
        : '目标期未开始';

  const canVerifyOutcome = Boolean(onVerify && forecastResearchInput(viewpoint, asOf));
  const safeProgressUrl = progress ? publicEvidenceUrl(progress.url)?.toString() ?? null : null;

  return (
    <article className="px-5 py-4 hover:bg-slate-50/50 dark:hover:bg-slate-900/35 transition-colors grid min-w-0 gap-4 sm:grid-cols-[11.5rem_minmax(0,1fr)] items-start">
      {/* Left: Crisp Time Anchor Column */}
      <div className="sm:border-r sm:border-slate-200/80 dark:sm:border-slate-800 sm:pr-4 space-y-1">
        <p
          className={`text-sm font-semibold font-mono tabular-nums leading-snug ${
            target ? 'text-blue-700 dark:text-blue-400' : 'text-slate-500 dark:text-slate-400'
          }`}
        >
          {target?.label ?? '未设定明确期限'}
        </p>
        <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">
          {origin ? (
            <>
              {origin.label} <time dateTime={origin.date}>{origin.date}</time>
            </>
          ) : (
            '发言日期待核'
          )}
        </p>
        <p className={`text-[11px] font-medium ${timeStateTone(timeState)}`}>{timeState}</p>
      </div>

      {/* Right: Clean Editorial Claim & Verification Body */}
      <div className="min-w-0 space-y-2">
        {/* Top unboxed metadata row */}
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
          {onOpenLeader && (
            <>
              <button
                type="button"
                onClick={() => onOpenLeader(viewpoint.leaderId)}
                className="inline-flex items-center gap-1.5 font-semibold text-slate-900 dark:text-slate-100 hover:underline"
              >
                <LeaderAvatar
                  name={viewpoint.leader.name}
                  avatarUrl={viewpoint.leader.avatarUrl}
                  initials={viewpoint.leader.avatarInitials}
                  tone={viewpoint.leader.avatarTone}
                  size="xs"
                />
                <span>
                  {viewpoint.leader.nameCn
                    ? `${viewpoint.leader.nameCn} · ${viewpoint.leader.name}`
                    : viewpoint.leader.name}
                </span>
              </button>
              <span className="text-slate-400 dark:text-slate-500">{viewpoint.leader.company}</span>
              <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
                ·
              </span>
            </>
          )}
          <span className="font-medium text-slate-700 dark:text-slate-300">
            {viewpoint.domainTag}
          </span>
          <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
            ·
          </span>
          <span>{FORECAST_CLAIM_LABELS[claimType]}</span>
        </div>

        {/* Core Forecast Headline */}
        <h3 className="text-[15px] font-medium leading-relaxed text-slate-900 dark:text-slate-50 max-w-3xl">
          <button
            type="button"
            onClick={() => onSelectEvidence(viewpoint)}
            className="text-left hover:text-blue-700 dark:hover:text-blue-400 transition-colors"
          >
            {viewpoint.summary}
          </button>
        </h3>

        {scope && (
          <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400 max-w-3xl">
            {scope}
          </p>
        )}

        {/* Verification Result Strip (unboxed, hairline-separated when present) */}
        {(progress || timeState === '目标期已过') && (
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800/80 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
            <span className={`font-semibold ${progressTextTone(progress?.label)}`}>
              {progress?.label ?? '结果待核'}
            </span>
            {progress && (
              <>
                <span aria-hidden="true" className="mx-1.5 text-slate-300 dark:text-slate-700">
                  ·
                </span>
                <time dateTime={progress.date} className="font-mono tabular-nums text-slate-500">
                  {progress.date}
                </time>
                <span aria-hidden="true" className="mx-1.5 text-slate-300 dark:text-slate-700">
                  ·
                </span>
                <span className="text-slate-700 dark:text-slate-300">{progress.note}</span>
                {safeProgressUrl && (
                  <>
                    {' '}
                    <a
                      className="inline-flex items-center gap-0.5 font-medium text-blue-700 hover:underline dark:text-blue-400 whitespace-nowrap"
                      href={safeProgressUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      核验出处
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </>
                )}
              </>
            )}
          </div>
        )}

        {/* Quiet Footer Actions */}
        <div className="pt-0.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
          <button
            type="button"
            onClick={() => onSelectEvidence(viewpoint)}
            className="inline-flex items-center gap-1 font-medium text-blue-700 hover:underline dark:text-blue-400"
          >
            查看原话与出处
            <ExternalLink className="w-3 h-3" />
          </button>

          {canVerifyOutcome && (
            <button
              type="button"
              disabled={verificationBusy || verifying}
              onClick={() => void onVerify?.(viewpoint.id)}
              className="inline-flex items-center gap-1 font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 disabled:cursor-wait disabled:opacity-60"
            >
              {verifying ? (
                <>
                  <Loader2 className="w-3 h-3 animate-spin" />
                  {t('检索线索中…', 'Searching for evidence…')}
                </>
              ) : (
                <>
                  <RefreshCw className="w-3 h-3" />
                  {progress ? t('重新检索线索', 'Search for more evidence') : t('AI 检索核验线索', 'Find evidence with AI')}
                </>
              )}
            </button>
          )}
        </div>

        {verifyNotice && (
          <p
            role={verifyNotice.tone === 'error' ? 'alert' : 'status'}
            className={`text-xs leading-relaxed ${
              verifyNotice.tone === 'error'
                ? 'text-rose-700 dark:text-rose-300'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            {verifyNotice.message}
            {verifyNotice.sourceUrl && (
              <> <a href={verifyNotice.sourceUrl} target="_blank" rel="noopener noreferrer" className="text-blue-700 underline dark:text-blue-400">{t('查看候选佐证', 'View candidate evidence')}</a></>
            )}
          </p>
        )}
      </div>
    </article>
  );
}
