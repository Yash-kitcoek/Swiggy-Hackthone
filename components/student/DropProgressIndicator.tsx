import { DropStatus } from '@/lib/types';
import clsx from 'clsx';

interface DropProgressIndicatorProps {
  currentCount: number;
  threshold: number;
  capacity: number;
  status: DropStatus;
}

export function DropProgressIndicator({ 
  currentCount, 
  threshold, 
  capacity, 
  status 
}: DropProgressIndicatorProps) {
  const progressPercentage = (currentCount / capacity) * 100;
  const thresholdPercentage = (threshold / capacity) * 100;
  const isThresholdMet = currentCount >= threshold;

  const statusConfig: Record<DropStatus, { label: string; color: string }> = {
    OPEN: { label: 'Open for Joining', color: 'text-blue-600' },
    THRESHOLD_REACHED: { label: 'Threshold Reached', color: 'text-success-600' },
    CONFIRMED: { label: 'Confirmed', color: 'text-primary-600' },
    PREPARING: { label: 'Preparing', color: 'text-accent-600' },
    READY: { label: 'Ready for Pickup', color: 'text-success-600' },
    COMPLETED: { label: 'Completed', color: 'text-gray-600' },
    EXPIRED: { label: 'Expired', color: 'text-red-600' },
    MERGED: { label: 'Merged', color: 'text-purple-600' },
    CANCELLED: { label: 'Cancelled', color: 'text-red-600' },
  };

  const config = statusConfig[status];

  return (
    <div className="space-y-3">
      {/* Status badge */}
      <div className="flex items-center justify-between">
        <span className={clsx('text-sm font-medium', config.color)}>
          {config.label}
        </span>
        <span className="text-sm text-gray-600">
          {currentCount}/{capacity} students
        </span>
      </div>

      {/* Progress bar */}
      <div className="relative">
        <div className="h-3 bg-gray-200 rounded-full overflow-hidden">
          <div
            className={clsx(
              'h-full transition-all duration-500',
              isThresholdMet ? 'bg-gradient-to-r from-success-500 to-success-600' : 'bg-gradient-to-r from-primary-500 to-primary-600'
            )}
            style={{ width: `${Math.min(100, progressPercentage)}%` }}
          />
        </div>

        {/* Threshold marker */}
        <div
          className="absolute top-0 bottom-0 w-0.5 bg-accent-500"
          style={{ left: `${thresholdPercentage}%` }}
        >
          <div className="absolute -top-6 left-1/2 -translate-x-1/2 whitespace-nowrap">
            <div className="text-xs font-medium text-accent-700 bg-accent-50 px-2 py-0.5 rounded border border-accent-200">
              Min: {threshold}
            </div>
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="flex items-center justify-between text-xs text-gray-600">
        <div>
          {isThresholdMet ? (
            <span className="text-success-600 font-medium">✓ Minimum reached</span>
          ) : (
            <span>
              {threshold - currentCount} more needed
            </span>
          )}
        </div>
        <div>
          {capacity - currentCount} spots left
        </div>
      </div>
    </div>
  );
}
