import { predictionReviewStatusLite } from '../lib/formatLite.ts';
import type { ViewpointRecord } from '../types/research.ts';

export function ViewpointEvidenceStatus({ viewpoint }: { viewpoint: ViewpointRecord }) {
  const review = predictionReviewStatusLite(viewpoint);
  return (
    <span className="inline-flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px]">
      <span
        className={
          viewpoint.sourceDateVerified
            ? 'text-slate-500 dark:text-slate-400'
            : 'text-amber-700 dark:text-amber-400 font-medium'
        }
      >
        {viewpoint.sourceDateVerified ? '出处已核对' : '出处待核对'}
      </span>
      {review && (
        <>
          <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
            ·
          </span>
          <span className={`font-medium ${review.tone}`}>复盘：{review.label}</span>
        </>
      )}
    </span>
  );
}
