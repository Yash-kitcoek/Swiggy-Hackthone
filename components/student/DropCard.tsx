import Link from 'next/link';
import { Card } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { CountdownTimer } from './CountdownTimer';
import { DropStatus } from '@/lib/types';
import clsx from 'clsx';

interface DropCardProps {
  drop: {
    id: string;
    name: string;
    description: string | null;
    status: DropStatus;
    currentCount: number;
    threshold: number;
    capacity: number;
    cutoffAt: Date;
    pickupAt: Date;
    restaurant: {
      name: string;
      cuisine: string;
      rating: number;
    };
    pickupPoint: {
      name: string;
      location: string;
    };
    priceTiers: Array<{ minStudents: number; pricePerPerson: number }>;
  };
}

export function DropCard({ drop }: DropCardProps) {
  const isActive = drop.status === 'OPEN' || drop.status === 'THRESHOLD_REACHED';
  const currentTier = [...drop.priceTiers]
    .sort((a, b) => b.minStudents - a.minStudents)
    .find(t => drop.currentCount >= t.minStudents) || drop.priceTiers[0];

  const progressPercentage = (drop.currentCount / drop.capacity) * 100;
  const isNearThreshold = drop.currentCount >= drop.threshold * 0.7 && drop.currentCount < drop.threshold;

  return (
    <Link href={`/drops/${drop.id}`}>
      <Card hover padding="none" className={clsx({
        'opacity-60': !isActive,
      })}>
        <div className="p-4">
          {/* Header */}
          <div className="flex items-start justify-between mb-3">
            <div className="flex-1">
              <h3 className="font-semibold text-gray-900 mb-1">{drop.name}</h3>
              <div className="text-sm text-gray-600">
                {drop.restaurant.name} • {drop.restaurant.cuisine}
              </div>
              {drop.description && (
                <p className="text-sm text-gray-500 mt-1">{drop.description}</p>
              )}
            </div>
            <div className="ml-3">
              <Badge
                variant={
                  drop.status === 'OPEN' ? 'info' :
                  drop.status === 'THRESHOLD_REACHED' ? 'success' :
                  drop.status === 'EXPIRED' ? 'error' :
                  'default'
                }
                size="sm"
              >
                {drop.status}
              </Badge>
            </div>
          </div>

          {/* Price */}
          <div className="bg-primary-50 rounded-lg px-3 py-2 mb-3">
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-bold text-primary-700">
                ₹{currentTier.pricePerPerson}
              </span>
              <span className="text-sm text-gray-600">/person</span>
            </div>
          </div>

          {/* Progress */}
          <div className="mb-3">
            <div className="flex items-center justify-between text-sm mb-2">
              <span className="text-gray-700 font-medium">
                {drop.currentCount}/{drop.capacity} joined
              </span>
              {isNearThreshold && (
                <span className="text-accent-600 text-xs font-medium">
                  {drop.threshold - drop.currentCount} more for minimum
                </span>
              )}
            </div>
            <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
              <div
                className={clsx(
                  'h-full transition-all duration-500',
                  drop.currentCount >= drop.threshold
                    ? 'bg-gradient-to-r from-success-500 to-success-600'
                    : 'bg-gradient-to-r from-primary-500 to-primary-600'
                )}
                style={{ width: `${Math.min(100, progressPercentage)}%` }}
              />
            </div>
          </div>

          {/* Footer */}
          <div className="flex items-center justify-between pt-3 border-t border-gray-200">
            <div className="flex items-center gap-2 text-sm text-gray-600">
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
              <span>{drop.pickupPoint.name}</span>
            </div>
            {isActive && (
              <CountdownTimer targetDate={drop.cutoffAt} />
            )}
          </div>
        </div>
      </Card>
    </Link>
  );
}
