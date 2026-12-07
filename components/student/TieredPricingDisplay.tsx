import { CurrentPricing } from '@/lib/types';
import { Badge } from '../ui/Badge';

interface TieredPricingDisplayProps {
  pricing: CurrentPricing;
  dataSource?: 'SEEDED' | 'SIMULATED' | 'LIVE MCP';
}

export function TieredPricingDisplay({ pricing, dataSource = 'SEEDED' }: TieredPricingDisplayProps) {
  const { currentPrice, currentCount, nextTier, studentsToNextTier } = pricing;

  return (
    <div className="bg-gradient-to-br from-primary-50 to-accent-50 rounded-lg p-4 border border-primary-200">
      <div className="flex items-start justify-between mb-3">
        <div>
          <div className="text-sm text-gray-600 mb-1">Current Price</div>
          <div className="text-3xl font-bold text-primary-700">
            ₹{currentPrice}
            <span className="text-lg text-gray-600">/person</span>
          </div>
        </div>
        <Badge variant={dataSource} size="sm">{dataSource}</Badge>
      </div>

      {nextTier && studentsToNextTier && (
        <div className="bg-white/80 rounded-md p-3 mt-3">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-sm font-medium text-gray-900">
                {studentsToNextTier} more {studentsToNextTier === 1 ? 'student' : 'students'} to unlock
              </div>
              <div className="text-xs text-gray-600 mt-0.5">
                Next price: ₹{nextTier.pricePerPerson}/person
              </div>
            </div>
            <div className="text-right">
              <div className="text-lg font-bold text-success-600">
                Save ₹{currentPrice - nextTier.pricePerPerson}
              </div>
              <div className="text-xs text-gray-600">per person</div>
            </div>
          </div>

          {/* Progress bar */}
          <div className="mt-3">
            <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-primary-500 to-accent-500 transition-all duration-500"
                style={{
                  width: `${Math.min(100, (currentCount / nextTier.minStudents) * 100)}%`,
                }}
              />
            </div>
            <div className="flex justify-between mt-1 text-xs text-gray-600">
              <span>{currentCount} joined</span>
              <span>{nextTier.minStudents} needed</span>
            </div>
          </div>
        </div>
      )}

      {!nextTier && (
        <div className="bg-success-50 border border-success-200 rounded-md p-3 mt-3">
          <div className="flex items-center gap-2">
            <svg className="h-5 w-5 text-success-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <span className="text-sm font-medium text-success-900">
              Best price unlocked! 🎉
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
