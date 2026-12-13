// Pilot economics model for Swiggy Squad. Pure functions, no UI, no I/O.
//
// Every default in PLACEHOLDER_SCENARIOS is a placeholder, not an estimate.
// Replace them with survey data before using any output in slides.
//
// Formulas (rates are fractions, 0-1; money in rupees; period = one month):
//   convertedUsers   = eligibleUsers × awarenessRate × trialConversion
//   grossOrders      = convertedUsers × ordersPerConvertedUserPerMonth
//   incrementalOrders= grossOrders × (1 − cannibalisationRate)
//   GOV              = incrementalOrders × averageOrderValue
//   netRevenue       = GOV × commissionRate
//   contributionPerOrder =
//       averageOrderValue × commissionRate
//     − discountPerOrder            (only when discountFundedBy = 'swiggy')
//     − paymentCostPerOrder
//     − supportCostPerOrder
//     − deliveryCostPerOrder        (delivery/fulfilment cost NOT recovered from the students'
//                                    shared delivery fee; 0 if the shared fee covers it)
//   monthlyContribution = incrementalOrders × contributionPerOrder
//
// Extra output, not in the original spec but needed for an honest answer:
//   cannibalisedDiscountCost = (grossOrders − incrementalOrders) × swiggy-funded discount
//     Orders that would have happened anyway still receive a Swiggy-funded discount once they
//     move into Squad. monthlyContributionNet = monthlyContribution − cannibalisedDiscountCost.

export type DiscountFunder = 'restaurant' | 'swiggy' | 'none';

export interface PilotInputs {
  eligibleUsers: number;
  awarenessRate: number;
  trialConversion: number;
  ordersPerConvertedUserPerMonth: number;
  averageOrderValue: number;
  deliveryCostPerOrder: number;
  commissionRate: number;
  discountPerOrder: number;
  discountFundedBy: DiscountFunder;
  paymentCostPerOrder: number;
  supportCostPerOrder: number;
  cannibalisationRate: number;
}

export interface PilotResult {
  convertedUsers: number;
  grossOrders: number;
  incrementalOrders: number;
  gov: number;
  netRevenue: number;
  /** Discount per order that Swiggy pays (0 unless discountFundedBy = 'swiggy'). */
  swiggyDiscountPerOrder: number;
  contributionPerOrder: number;
  monthlyContribution: number;
  cannibalisedDiscountCost: number;
  monthlyContributionNet: number;
  breakEven: BreakEven;
  warnings: string[];
}

export interface BreakEven {
  /**
   * Swiggy-funded discount per order at which contributionPerOrder = 0.
   * null when the discount isn't Swiggy-funded (it then doesn't affect Swiggy's contribution).
   */
  discountPerOrder: number | null;
  /**
   * Same, but on monthlyContributionNet (also pays the discount on cannibalised orders):
   * contributionBeforeDiscount × (1 − cannibalisationRate). null when not Swiggy-funded.
   */
  discountPerOrderNet: number | null;
  /**
   * Cannibalisation rate (0-1) at which monthlyContributionNet = 0.
   * 1 when nothing but 100% cannibalisation zeroes it (no Swiggy-funded discount);
   * 0 when contribution is already ≤ 0 with no cannibalisation.
   */
  cannibalisationRate: number;
}

export const FIELD_INFO: Record<keyof PilotInputs, { label: string; unit: 'count' | 'rate' | 'rupees' | 'funder'; help: string }> = {
  eligibleUsers: { label: 'Eligible users', unit: 'count', help: 'Students on the pilot campus who could use it' },
  awarenessRate: { label: 'Awareness rate', unit: 'rate', help: 'Share of eligible users who hear about it' },
  trialConversion: { label: 'Trial conversion', unit: 'rate', help: 'Share of aware users who order at least once' },
  ordersPerConvertedUserPerMonth: { label: 'Orders per converted user / month', unit: 'count', help: 'Squad orders per converted user per month' },
  averageOrderValue: { label: 'Average order value', unit: 'rupees', help: 'Food value per order (₹)' },
  deliveryCostPerOrder: { label: 'Unrecovered delivery cost / order', unit: 'rupees', help: "Fulfilment cost per order not covered by students' shared delivery fee (₹)" },
  commissionRate: { label: 'Commission rate', unit: 'rate', help: "Swiggy's commission on order value" },
  discountPerOrder: { label: 'Discount per order', unit: 'rupees', help: 'Money off the food per order (₹)' },
  discountFundedBy: { label: 'Discount funded by', unit: 'funder', help: "Only a Swiggy-funded discount reduces Swiggy's contribution" },
  paymentCostPerOrder: { label: 'Payment cost / order', unit: 'rupees', help: 'Payment gateway cost per order (₹)' },
  supportCostPerOrder: { label: 'Support cost / order', unit: 'rupees', help: 'Customer support cost per order (₹)' },
  cannibalisationRate: { label: 'Cannibalisation rate', unit: 'rate', help: 'Share of Squad orders that would have happened anyway' },
};

export const INPUT_KEYS = Object.keys(FIELD_INFO) as (keyof PilotInputs)[];

export type ScenarioName = 'low' | 'base' | 'high';
export type ScenarioSet = Record<ScenarioName, PilotInputs>;

/**
 * PLACEHOLDER inputs. Round numbers chosen only so the model runs.
 * They are NOT estimates and must be replaced with survey data before use.
 * Only the demand-side inputs differ between scenarios.
 */
export const PLACEHOLDER_SCENARIOS: ScenarioSet = Object.freeze({
  low: {
    eligibleUsers: 1000, awarenessRate: 0.2, trialConversion: 0.1, ordersPerConvertedUserPerMonth: 2,
    averageOrderValue: 200, deliveryCostPerOrder: 10, commissionRate: 0.2, discountPerOrder: 10,
    discountFundedBy: 'swiggy', paymentCostPerOrder: 5, supportCostPerOrder: 5, cannibalisationRate: 0.5,
  },
  base: {
    eligibleUsers: 1000, awarenessRate: 0.4, trialConversion: 0.2, ordersPerConvertedUserPerMonth: 4,
    averageOrderValue: 200, deliveryCostPerOrder: 10, commissionRate: 0.2, discountPerOrder: 10,
    discountFundedBy: 'swiggy', paymentCostPerOrder: 5, supportCostPerOrder: 5, cannibalisationRate: 0.3,
  },
  high: {
    eligibleUsers: 1000, awarenessRate: 0.6, trialConversion: 0.3, ordersPerConvertedUserPerMonth: 6,
    averageOrderValue: 200, deliveryCostPerOrder: 10, commissionRate: 0.2, discountPerOrder: 10,
    discountFundedBy: 'swiggy', paymentCostPerOrder: 5, supportCostPerOrder: 5, cannibalisationRate: 0.1,
  },
}) as ScenarioSet;

export const PLACEHOLDER_TAG = 'PLACEHOLDER - replace with survey data';

export function validateInputs(i: PilotInputs): string[] {
  const errors: string[] = [];
  for (const key of INPUT_KEYS) {
    const info = FIELD_INFO[key];
    const v = i[key];
    if (info.unit === 'funder') {
      if (!['restaurant', 'swiggy', 'none'].includes(v as string)) errors.push(`${info.label}: must be restaurant, swiggy or none`);
      continue;
    }
    if (typeof v !== 'number' || !Number.isFinite(v)) { errors.push(`${info.label}: must be a number`); continue; }
    if (v < 0) errors.push(`${info.label}: can't be negative`);
    if (info.unit === 'rate' && v > 1) errors.push(`${info.label}: must be between 0% and 100%`);
  }
  return errors;
}

/** Contribution per order before any Swiggy-funded discount. */
function contributionBeforeDiscount(i: PilotInputs): number {
  return i.averageOrderValue * i.commissionRate - i.paymentCostPerOrder - i.supportCostPerOrder - i.deliveryCostPerOrder;
}

export function swiggyDiscountPerOrder(i: PilotInputs): number {
  return i.discountFundedBy === 'swiggy' ? i.discountPerOrder : 0;
}

export function computePilot(i: PilotInputs): PilotResult {
  const convertedUsers = i.eligibleUsers * i.awarenessRate * i.trialConversion;
  const grossOrders = convertedUsers * i.ordersPerConvertedUserPerMonth;
  const incrementalOrders = grossOrders * (1 - i.cannibalisationRate);
  const gov = incrementalOrders * i.averageOrderValue;
  const netRevenue = gov * i.commissionRate;
  const disc = swiggyDiscountPerOrder(i);
  const contributionPerOrder = contributionBeforeDiscount(i) - disc;
  const monthlyContribution = incrementalOrders * contributionPerOrder;
  const cannibalisedDiscountCost = (grossOrders - incrementalOrders) * disc;
  const monthlyContributionNet = monthlyContribution - cannibalisedDiscountCost;

  const warnings: string[] = [];
  if (contributionPerOrder < 0) warnings.push('Contribution per order is negative: every incremental order loses money.');
  if (i.discountFundedBy === 'none' && i.discountPerOrder > 0) {
    warnings.push("Discount per order is set but 'funded by' is none, so it is ignored. Choose restaurant or swiggy.");
  }
  if (monthlyContribution >= 0 && monthlyContributionNet < 0) {
    warnings.push('Positive on incremental orders, but negative once the discount on cannibalised orders is counted.');
  }

  return {
    convertedUsers,
    grossOrders,
    incrementalOrders,
    gov,
    netRevenue,
    swiggyDiscountPerOrder: disc,
    contributionPerOrder,
    monthlyContribution,
    cannibalisedDiscountCost,
    monthlyContributionNet,
    breakEven: breakEven(i),
    warnings,
  };
}

export function breakEven(i: PilotInputs): BreakEven {
  const base = contributionBeforeDiscount(i);
  const swiggyFunded = i.discountFundedBy === 'swiggy';

  // Net = gross × [(1 − c)(base − d) − c·d] = gross × [(1 − c)·base − d]  → zero at c* = 1 − d/base.
  const d = swiggyDiscountPerOrder(i);
  let cannibalisationRate: number;
  if (base - d <= 0) cannibalisationRate = 0; // already ≤ 0 with no cannibalisation
  else if (d <= 0) cannibalisationRate = 1; // only 100% cannibalisation zeroes it
  else cannibalisationRate = clamp01(1 - d / base);

  return {
    discountPerOrder: swiggyFunded ? base : null,
    discountPerOrderNet: swiggyFunded ? base * (1 - i.cannibalisationRate) : null,
    cannibalisationRate,
  };
}

export function computeScenarios(set: ScenarioSet): Record<ScenarioName, PilotResult> {
  return { low: computePilot(set.low), base: computePilot(set.base), high: computePilot(set.high) };
}

/** Points for the sensitivity chart: vary one input, keep the rest. */
export function sensitivity(
  i: PilotInputs,
  field: 'discountPerOrder' | 'cannibalisationRate',
  from: number,
  to: number,
  steps = 20
): { x: number; contributionPerOrder: number; monthlyContribution: number; monthlyContributionNet: number }[] {
  const out = [];
  const n = Math.max(1, Math.floor(steps));
  for (let k = 0; k <= n; k++) {
    const x = from + ((to - from) * k) / n;
    const r = computePilot({ ...i, [field]: x });
    out.push({
      x: Math.round(x * 1000) / 1000,
      contributionPerOrder: r.contributionPerOrder,
      monthlyContribution: r.monthlyContribution,
      monthlyContributionNet: r.monthlyContributionNet,
    });
  }
  return out;
}

// ---------------------------------------------------------------------------
// Export helpers (for the slides)
// ---------------------------------------------------------------------------

const OUTPUT_ROWS: [keyof PilotResult, string][] = [
  ['convertedUsers', 'Converted users'],
  ['grossOrders', 'Gross orders / month'],
  ['incrementalOrders', 'Incremental orders / month'],
  ['gov', 'GOV / month (₹)'],
  ['netRevenue', 'Net revenue / month (₹)'],
  ['contributionPerOrder', 'Contribution per order (₹)'],
  ['monthlyContribution', 'Monthly contribution (₹)'],
  ['cannibalisedDiscountCost', 'Discount paid on cannibalised orders (₹)'],
  ['monthlyContributionNet', 'Monthly contribution incl. cannibalised discount (₹)'],
];

export function scenariosToJSON(set: ScenarioSet, placeholderFields: Record<ScenarioName, (keyof PilotInputs)[]>): string {
  const results = computeScenarios(set);
  return JSON.stringify(
    {
      note: `Inputs listed under placeholderInputs are still ${PLACEHOLDER_TAG}.`,
      generatedAt: new Date().toISOString(),
      scenarios: (['low', 'base', 'high'] as ScenarioName[]).map((name) => ({
        name,
        inputs: set[name],
        placeholderInputs: placeholderFields[name],
        results: results[name],
      })),
    },
    null,
    2
  );
}

const csvCell = (v: unknown) => {
  const s = String(v ?? '');
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
const fmt = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(2));

export function scenariosToCSV(set: ScenarioSet, placeholderFields: Record<ScenarioName, (keyof PilotInputs)[]>): string {
  const results = computeScenarios(set);
  const names: ScenarioName[] = ['low', 'base', 'high'];
  const rows: string[][] = [['Section', 'Field', 'Low', 'Base', 'High', 'Placeholder in']];
  for (const key of INPUT_KEYS) {
    const ph = names.filter((n) => placeholderFields[n].includes(key));
    rows.push([
      'Input',
      FIELD_INFO[key].label,
      ...names.map((n) => (typeof set[n][key] === 'number' ? fmt(set[n][key] as number) : String(set[n][key]))),
      ph.length ? ph.join(' ') : '',
    ]);
  }
  for (const [key, label] of OUTPUT_ROWS) {
    rows.push(['Output', label, ...names.map((n) => fmt(results[n][key] as number)), '']);
  }
  rows.push(['Break-even', 'Swiggy-funded discount per order (₹)', ...names.map((n) => results[n].breakEven.discountPerOrder == null ? 'n/a' : fmt(results[n].breakEven.discountPerOrder!)), '']);
  rows.push(['Break-even', 'Cannibalisation rate', ...names.map((n) => fmt(results[n].breakEven.cannibalisationRate)), '']);
  return rows.map((r) => r.map(csvCell).join(',')).join('\r\n');
}

function clamp01(n: number) {
  return Math.min(1, Math.max(0, n));
}
