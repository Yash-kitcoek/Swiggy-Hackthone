/**
 * @jest-environment node
 */
import {
  PLACEHOLDER_SCENARIOS,
  PLACEHOLDER_TAG,
  INPUT_KEYS,
  breakEven,
  computePilot,
  computeScenarios,
  scenariosToCSV,
  scenariosToJSON,
  sensitivity,
  validateInputs,
  type PilotInputs,
} from '@/lib/pilot-model';

// Hand-calculated reference case (not placeholders; chosen to make the arithmetic easy).
//   converted   = 1000 × 0.5 × 0.2         = 100
//   gross       = 100 × 3                   = 300
//   incremental = 300 × (1 − 0.2)           = 240
//   GOV         = 240 × 250                 = 60,000
//   netRevenue  = 60,000 × 0.2              = 12,000
//   before disc = 250 × 0.2 − 4 − 6 − 5     = 35
//   cpo (swiggy-funded ₹10)                 = 25
//   monthly     = 240 × 25                  = 6,000
//   cannibalised discount = (300 − 240) × 10 = 600 → net 5,400
//   break-even discount = 35; net = 35 × 0.8 = 28; break-even cannibalisation = 1 − 10/35
const REF: PilotInputs = {
  eligibleUsers: 1000,
  awarenessRate: 0.5,
  trialConversion: 0.2,
  ordersPerConvertedUserPerMonth: 3,
  averageOrderValue: 250,
  deliveryCostPerOrder: 5,
  commissionRate: 0.2,
  discountPerOrder: 10,
  discountFundedBy: 'swiggy',
  paymentCostPerOrder: 4,
  supportCostPerOrder: 6,
  cannibalisationRate: 0.2,
};

describe('Pilot model formulas (hand-calculated)', () => {
  const r = computePilot(REF);

  it('computes the funnel', () => {
    expect(r.convertedUsers).toBeCloseTo(100);
    expect(r.grossOrders).toBeCloseTo(300);
    expect(r.incrementalOrders).toBeCloseTo(240);
  });

  it('computes GOV and net revenue', () => {
    expect(r.gov).toBeCloseTo(60_000);
    expect(r.netRevenue).toBeCloseTo(12_000);
  });

  it('computes contribution per order and per month', () => {
    expect(r.contributionPerOrder).toBeCloseTo(25);
    expect(r.monthlyContribution).toBeCloseTo(6_000);
  });

  it('counts the Swiggy-funded discount paid on cannibalised orders separately', () => {
    expect(r.cannibalisedDiscountCost).toBeCloseTo(600);
    expect(r.monthlyContributionNet).toBeCloseTo(5_400);
  });

  it('computes break-even discount and cannibalisation', () => {
    expect(r.breakEven.discountPerOrder).toBeCloseTo(35);
    expect(r.breakEven.discountPerOrderNet).toBeCloseTo(28);
    expect(r.breakEven.cannibalisationRate).toBeCloseTo(1 - 10 / 35, 6);
    // Plugging the break-even values back in really gives zero.
    expect(computePilot({ ...REF, discountPerOrder: 35 }).contributionPerOrder).toBeCloseTo(0);
    expect(computePilot({ ...REF, discountPerOrder: 28 }).monthlyContributionNet).toBeCloseTo(0);
    expect(computePilot({ ...REF, cannibalisationRate: 1 - 10 / 35 }).monthlyContributionNet).toBeCloseTo(0);
  });

  it('has no warnings for the healthy reference case', () => {
    expect(r.warnings).toEqual([]);
  });
});

describe('Who funds the discount', () => {
  it('restaurant-funded discount does not reduce Swiggy contribution', () => {
    const r = computePilot({ ...REF, discountFundedBy: 'restaurant' });
    expect(r.swiggyDiscountPerOrder).toBe(0);
    expect(r.contributionPerOrder).toBeCloseTo(35); // 50 − 4 − 6 − 5
    expect(r.monthlyContribution).toBeCloseTo(8_400); // 240 × 35
    expect(r.cannibalisedDiscountCost).toBe(0);
    expect(r.breakEven.discountPerOrder).toBeNull();
    expect(r.breakEven.cannibalisationRate).toBe(1);
  });

  it('swiggy-funded costs exactly discount × incremental orders more than restaurant-funded', () => {
    const swiggy = computePilot(REF);
    const restaurant = computePilot({ ...REF, discountFundedBy: 'restaurant' });
    expect(restaurant.monthlyContribution - swiggy.monthlyContribution).toBeCloseTo(240 * 10);
  });

  it("'none' ignores the discount and warns", () => {
    const r = computePilot({ ...REF, discountFundedBy: 'none' });
    expect(r.contributionPerOrder).toBeCloseTo(35);
    expect(r.warnings.join(' ')).toMatch(/funded by.*none/i);
  });
});

describe('Edge cases', () => {
  it('zero conversion gives zero orders, GOV and contribution', () => {
    const r = computePilot({ ...REF, trialConversion: 0 });
    expect(r.grossOrders).toBe(0);
    expect(r.incrementalOrders).toBe(0);
    expect(r.gov).toBe(0);
    expect(r.netRevenue).toBe(0);
    expect(r.monthlyContribution).toBe(0);
    expect(r.contributionPerOrder).toBeCloseTo(25); // per-order economics don't depend on volume
  });

  it('100% cannibalisation leaves no incremental orders but still pays the discount', () => {
    const r = computePilot({ ...REF, cannibalisationRate: 1 });
    expect(r.incrementalOrders).toBe(0);
    expect(r.gov).toBe(0);
    expect(r.monthlyContribution).toBe(0);
    expect(r.cannibalisedDiscountCost).toBeCloseTo(300 * 10);
    expect(r.monthlyContributionNet).toBeCloseTo(-3_000);
  });

  it('flags a negative contribution per order', () => {
    const r = computePilot({ ...REF, discountPerOrder: 40 });
    expect(r.contributionPerOrder).toBeCloseTo(-5);
    expect(r.monthlyContribution).toBeCloseTo(-1_200);
    expect(r.warnings[0]).toMatch(/negative/i);
    expect(breakEven({ ...REF, discountPerOrder: 40 }).cannibalisationRate).toBe(0);
  });

  it('validates inputs', () => {
    expect(validateInputs(REF)).toEqual([]);
    expect(validateInputs({ ...REF, awarenessRate: 1.5 }).join()).toMatch(/Awareness rate.*between 0% and 100%/);
    expect(validateInputs({ ...REF, averageOrderValue: -1 }).join()).toMatch(/negative/);
    expect(validateInputs({ ...REF, eligibleUsers: NaN }).join()).toMatch(/number/);
    expect(validateInputs({ ...REF, discountFundedBy: 'someone' as any }).join()).toMatch(/restaurant, swiggy or none/);
  });
});

describe('Scenarios, sensitivity and export', () => {
  it('runs Low / Base / High from three input sets', () => {
    const s = computeScenarios({ low: { ...REF, awarenessRate: 0.25 }, base: REF, high: { ...REF, awarenessRate: 1 } });
    expect(s.low.incrementalOrders).toBeCloseTo(120);
    expect(s.base.incrementalOrders).toBeCloseTo(240);
    expect(s.high.incrementalOrders).toBeCloseTo(480);
  });

  it('placeholder scenarios are valid and ordered low ≤ base ≤ high on demand', () => {
    for (const n of ['low', 'base', 'high'] as const) expect(validateInputs(PLACEHOLDER_SCENARIOS[n])).toEqual([]);
    const s = computeScenarios(PLACEHOLDER_SCENARIOS);
    expect(s.low.incrementalOrders).toBeLessThanOrEqual(s.base.incrementalOrders);
    expect(s.base.incrementalOrders).toBeLessThanOrEqual(s.high.incrementalOrders);
  });

  it('sensitivity vs discount falls linearly and crosses zero at break-even', () => {
    const pts = sensitivity(REF, 'discountPerOrder', 0, 70, 14); // step ₹5
    expect(pts).toHaveLength(15);
    for (let k = 1; k < pts.length; k++) expect(pts[k].contributionPerOrder).toBeLessThan(pts[k - 1].contributionPerOrder);
    expect(pts.find((p) => p.x === 35)!.contributionPerOrder).toBeCloseTo(0);
  });

  it('sensitivity vs cannibalisation spans 0-100%', () => {
    const pts = sensitivity(REF, 'cannibalisationRate', 0, 1, 10);
    expect(pts[0].x).toBe(0);
    expect(pts[10].x).toBe(1);
    expect(pts[10].monthlyContribution).toBe(0);
  });

  it('exports mark which inputs are still placeholders', () => {
    const all = { low: [...INPUT_KEYS], base: [...INPUT_KEYS], high: [] as typeof INPUT_KEYS };
    const json = JSON.parse(scenariosToJSON(PLACEHOLDER_SCENARIOS, all));
    expect(json.note).toContain(PLACEHOLDER_TAG);
    expect(json.scenarios[0].placeholderInputs).toHaveLength(INPUT_KEYS.length);
    expect(json.scenarios[2].placeholderInputs).toHaveLength(0);
    expect(json.scenarios[1].results.monthlyContribution).toBeCloseTo(computePilot(PLACEHOLDER_SCENARIOS.base).monthlyContribution);

    const csv = scenariosToCSV(PLACEHOLDER_SCENARIOS, all);
    const lines = csv.split('\r\n');
    expect(lines[0]).toBe('Section,Field,Low,Base,High,Placeholder in');
    expect(lines.find((l) => l.startsWith('Input,Eligible users'))).toMatch(/low base$/);
    expect(csv).toMatch(/Output,Monthly contribution/);
  });
});
