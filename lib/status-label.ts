// Human labels and badge tones for drop statuses (the enum values are for code, not people).

export const STATUS_LABEL: Record<string, string> = {
  OPEN: 'Open',
  THRESHOLD_REACHED: 'Minimum reached',
  CONFIRMED: 'Confirmed',
  PREPARING: 'Preparing',
  READY: 'Ready for pickup',
  COMPLETED: 'Completed',
  EXPIRED: 'Expired',
  MERGED: 'Merged',
  CANCELLED: 'Cancelled',
};

export type StatusTone = 'info' | 'success' | 'warning' | 'error' | 'default';

export const STATUS_TONE: Record<string, StatusTone> = {
  OPEN: 'info',
  THRESHOLD_REACHED: 'success',
  CONFIRMED: 'success',
  PREPARING: 'warning',
  READY: 'success',
  COMPLETED: 'default',
  EXPIRED: 'error',
  MERGED: 'default',
  CANCELLED: 'error',
};

export function statusLabel(status: string): string {
  return STATUS_LABEL[status] ?? status.replace(/_/g, ' ').toLowerCase();
}

export function statusTone(status: string): StatusTone {
  return STATUS_TONE[status] ?? 'default';
}
