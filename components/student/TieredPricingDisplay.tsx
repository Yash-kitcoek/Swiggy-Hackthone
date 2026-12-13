import { CurrentPricing, DataSource } from '@/lib/types';
import { Badge } from '../ui/Badge';

interface TieredPricingDisplayProps {
  pricing: CurrentPricing;
  dataSource?: DataSource;
}

export function TieredPricingDisplay({ pricing, dataSource = 'SEEDED' }: TieredPricingDisplayProps) {
  const { currentPrice, currentCount, nextTier, studentsToNextTier } = pricing;

  return (
    <div className="glass rounded-[22px] p-5 sm:p-6 relative overflow-hidden">
      <span aria-hidden="true" className="absolute -right-10 -top-10 h-40 w-40 rounded-full opacity-60" style={{ background: 'radial-gradient(circle, rgba(34,211,238,.35), transparent 70%)' }} />
      <div className="relative flex items-start justify-between gap-3 mb-3">
        <div>
          <div className="text-[11px] font-extrabold uppercase tracking-[.14em] text-slate-400 mb-1">Delivery share now</div>
          <div className="font-heading text-4xl font-extrabold leading-none">
            <span className="grad-text">₹{currentPrice}</span>
            <span className="text-base font-semibold text-slate-500 ml-1">/person</span>
          </div>
        </div>
        <Badge variant={dataSource} size="sm" className="shrink-0">{dataSource === 'SEEDED' ? 'Demo data' : dataSource === 'SIMULATED' ? 'Simulated' : 'Live'}</Badge>
      </div>

      {nextTier && studentsToNextTier && (
        <div className="relative bg-white/80 border border-white rounded-2xl p-4 mt-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="text-sm font-bold text-slate-800">
                {studentsToNextTier} more {studentsToNextTier === 1 ? 'student' : 'students'} to unlock
              </div>
              <div className="text-xs text-gray-600 mt-0.5">
                Next delivery share: ₹{nextTier.pricePerPerson}/person
              </div>
            </div>
            <div className="text-right shrink-0">
              <div className="font-heading text-xl font-extrabold text-emerald-600">
                −₹{currentPrice - nextTier.pricePerPerson}
              </div>
              <div className="text-xs text-gray-600">delivery share per person</div>
            </div>
          </div>

          {/* Progress bar */}
          <div className="mt-3">
            <div className="sq-meter">
              <i style={{ width: `${Math.min(100, (currentCount / nextTier.minStudents) * 100)}%` }} />
            </div>
            <div className="flex justify-between mt-1.5 text-xs font-semibold text-slate-500">
              <span>{currentCount} joined</span>
              <span>{nextTier.minStudents} needed</span>
            </div>
          </div>
        </div>
      )}

      {!nextTier && (
        <div className="relative bg-emerald-50/90 border border-emerald-200 rounded-2xl p-3.5 mt-4">
          <div className="flex items-center gap-2">
            <svg className="h-5 w-5 text-success-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <span className="text-sm font-medium text-success-900">
              Lowest delivery share for this drop reached
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
