import type { PriceBreakdown } from '@/lib/pricing';

interface PriceBreakdownCardProps {
  breakdown: PriceBreakdown;
  /** e.g. "per student, at the current group size" */
  caption?: string;
}

const rupees = (n: number) =>
  `₹${n.toLocaleString('en-IN', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 })}`;

const FUNDER_LABEL = {
  restaurant: 'funded by the restaurant',
  swiggy: 'funded by Swiggy',
  none: '',
} as const;

/**
 * Transparent price breakdown: item total, delivery share, discount, final payable.
 * Every number comes from lib/pricing.ts priceBreakdown(); nothing here is hardcoded.
 */
export function PriceBreakdownCard({ breakdown, caption }: PriceBreakdownCardProps) {
  const { itemTotal, delivery, discount, finalPayable } = breakdown;

  return (
    <div className="text-sm">
      {caption && <p className="text-slate-500 font-medium mb-3">{caption}</p>}
      <dl className="divide-y divide-slate-200/70">
        <div className="flex justify-between gap-4 py-2">
          <dt className="text-slate-600 font-semibold min-w-0">Item total</dt>
          <dd className="font-bold text-slate-800 tabular-nums whitespace-nowrap">
            {itemTotal == null ? 'Added when you choose items' : rupees(itemTotal)}
          </dd>
        </div>

        <div className="flex justify-between gap-4 py-2">
          <dt className="text-slate-600 font-semibold min-w-0">
            Delivery share
            <div className="text-xs font-medium text-slate-400 mt-0.5">
              {delivery.savingPerPerson > 0
                ? `Alone you'd pay ${rupees(delivery.soloDeliveryFee)}. Splitting one delivery saves ${rupees(delivery.savingPerPerson)} (${delivery.savingPercent}%).`
                : `Same as ordering alone (${rupees(delivery.soloDeliveryFee)}) until more students join.`}
            </div>
          </dt>
          <dd className="font-bold text-slate-800 tabular-nums whitespace-nowrap">{rupees(delivery.deliveryShare)}</dd>
        </div>

        <div className="flex justify-between gap-4 py-2">
          <dt className="text-slate-600 font-semibold min-w-0">
            Discount
            <div className="text-xs font-medium text-slate-400 mt-0.5">
              {discount.amount > 0
                ? `${discount.percentOff}% off the food, ${FUNDER_LABEL[discount.discountFundedBy]}`
                : discount.discountFundedBy === 'none'
                  ? 'No discount on the food for this drop'
                  : `None at this group size (${FUNDER_LABEL[discount.discountFundedBy]})`}
            </div>
          </dt>
          <dd className="font-bold text-slate-800 tabular-nums whitespace-nowrap">
            {discount.amount > 0 ? `−${rupees(discount.amount)}` : rupees(0)}
          </dd>
        </div>

        <div className="flex items-baseline justify-between gap-4 pt-3 mt-1 border-t-2 border-dashed border-primary-200">
          <dt className="font-heading font-extrabold text-slate-800">Final payable</dt>
          <dd className="font-heading text-2xl font-extrabold tabular-nums whitespace-nowrap grad-text">
            {finalPayable == null ? `Items + ${rupees(delivery.deliveryShare)}` : rupees(finalPayable)}
          </dd>
        </div>
      </dl>
    </div>
  );
}
