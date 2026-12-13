// Pure helpers for the live group progress on the drop detail page (client-safe).

export const POLL_INTERVAL_MS = 5000;

const TERMINAL = ['COMPLETED', 'EXPIRED', 'MERGED', 'CANCELLED'];

/** Poll only while the drop can still change and the tab is visible. */
export function shouldPoll(status: string, visibility: DocumentVisibilityState | string): boolean {
  return !TERMINAL.includes(status) && visibility === 'visible';
}

export interface GroupProgress {
  /** 0-100, progress towards the threshold (not capacity). */
  percent: number;
  studentsNeeded: number;
  thresholdReached: boolean;
  /** "3 more students needed", "1 more student needed" or "Threshold reached". */
  label: string;
}

export function groupProgress(currentCount: number, threshold: number): GroupProgress {
  const safeThreshold = Math.max(1, threshold);
  const needed = Math.max(0, threshold - currentCount);
  const reached = currentCount >= threshold;
  return {
    percent: Math.min(100, Math.round((Math.max(0, currentCount) / safeThreshold) * 100)),
    studentsNeeded: needed,
    thresholdReached: reached,
    label: reached ? 'Threshold reached' : `${needed} more ${needed === 1 ? 'student' : 'students'} needed`,
  };
}

/** True exactly when a poll moves the drop from below to at/above its threshold. */
export function thresholdJustReached(prevCount: number, nextCount: number, threshold: number): boolean {
  return prevCount < threshold && nextCount >= threshold;
}
