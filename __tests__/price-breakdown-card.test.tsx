import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';
import { PriceBreakdownCard } from '@/components/student/PriceBreakdownCard';
import { priceBreakdown } from '@/lib/pricing';

const TIERS = [
  { minStudents: 1, pricePerPerson: 50 },
  { minStudents: 5, pricePerPerson: 45 },
  { minStudents: 8, pricePerPerson: 40 },
];

describe('PriceBreakdownCard', () => {
  it('shows item total, delivery share, discount and final payable from computed values', () => {
    render(
      <PriceBreakdownCard
        breakdown={priceBreakdown({
          itemTotal: 300,
          tiers: TIERS,
          count: 8,
          discount: { tiers: [{ minStudents: 5, percentOff: 10 }], discountFundedBy: 'restaurant' },
        })}
      />
    );
    expect(screen.getByText('₹300')).toBeInTheDocument();
    expect(screen.getByText('₹40')).toBeInTheDocument();
    expect(screen.getByText(/saves ₹10 \(20%\)/)).toBeInTheDocument(); // (50 − 40) / 50
    expect(screen.getByText('−₹30')).toBeInTheDocument();
    expect(screen.getByText(/funded by the restaurant/)).toBeInTheDocument();
    expect(screen.getByText('₹310')).toBeInTheDocument();
  });

  it('claims no discount and no saving when there is none', () => {
    render(<PriceBreakdownCard breakdown={priceBreakdown({ itemTotal: null, tiers: TIERS, count: 1 })} />);
    expect(screen.getByText('No discount on the food for this drop')).toBeInTheDocument();
    expect(screen.getByText(/Same as ordering alone/)).toBeInTheDocument();
    expect(screen.getByText('Added when you choose items')).toBeInTheDocument();
    expect(screen.queryByText(/%\)/)).not.toBeInTheDocument();
  });
});
