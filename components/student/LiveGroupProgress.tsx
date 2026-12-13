'use client';

import clsx from 'clsx';
import { CountdownTimer } from '@/components/student/CountdownTimer';
import { groupProgress } from '@/lib/live-progress';

interface LiveGroupProgressProps {
  currentCount: number;
  threshold: number;
  capacity: number;
  cutoffAt: Date | string;
  status: string;
  /** True for a few seconds after a poll flips the drop past its threshold. */
  justReached?: boolean;
  /** Set when the drop has finished and live updates have stopped. */
  paused?: boolean;
}

export function LiveGroupProgress({
  currentCount,
  threshold,
  capacity,
  cutoffAt,
  status,
  justReached = false,
  paused = false,
}: LiveGroupProgressProps) {
  const p = groupProgress(currentCount, threshold);
  const open = status === 'OPEN' || status === 'THRESHOLD_REACHED';

  return (
    <div className="space-y-4">
      {/* Count + countdown */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="font-heading text-4xl font-extrabold text-slate-800 tabular-nums leading-none" aria-live="polite">
            {currentCount}
            <span className="text-base font-semibold text-slate-500"> / {threshold} needed</span>
          </div>
          <div className="text-sm font-medium text-slate-500 mt-1.5">
            {currentCount === 1 ? '1 student has joined' : `${currentCount} students have joined`} · {Math.max(0, capacity - currentCount)} spots left
          </div>
        </div>
        {open && (
          <div className="text-right shrink-0">
            <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400 mb-0.5">Closes in</div>
            <CountdownTimer targetDate={new Date(cutoffAt)} />
          </div>
        )}
      </div>

      {/* Progress towards the threshold */}
      <div
        className={clsx('sq-meter', p.thresholdReached && 'done')}
        style={{ height: 12 }}
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={threshold}
        aria-valuenow={Math.min(currentCount, threshold)}
        aria-label="Progress towards the minimum group size"
      >
        <i style={{ width: `${p.percent}%` }} />
      </div>

      {/* Needed / reached */}
      {p.thresholdReached ? (
        <div
          role="status"
          className={clsx(
            'flex items-start gap-2 rounded-2xl border p-3.5 text-sm font-semibold transition-colors',
            'bg-emerald-50/90 border-emerald-200 text-emerald-900',
            justReached && 'ring-2 ring-success-500 motion-safe:animate-pulse'
          )}
        >
          <span aria-hidden>✓</span>
          <span>
            Threshold reached! This drop is going ahead.
            {open ? ' More students can still join until the cutoff.' : ''}
          </span>
        </div>
      ) : (
        <div className="text-sm font-bold text-primary-700" role="status">
          {p.label}
        </div>
      )}

      {paused && (
        <p className="text-xs text-gray-500">This drop has finished, so live updates have stopped.</p>
      )}
    </div>
  );
}
