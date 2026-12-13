// Pricing for drops: tier lookup, and a transparent per-student price breakdown.
//
// Two different kinds of saving are kept apart on purpose:
//
// 1. Shared delivery saving (cost-based, not a subsidy).
//    A drop's price tiers ARE the per-student share of the delivery fee at each group size
//    (pricePerPerson). One delivery is split between more students, so the share falls.
//    The saving is computed from the drop's own tiers: the share when ordering alone
//    (the minStudents = 1 tier) minus the share at the current group size.
//
// 2. Volume discount (money off the food).
//    Optional, configured per drop, and always says who pays for it:
//    'restaurant' (restaurant margin), 'swiggy' (platform cost) or 'none' (no discount).
//    Nothing in the app assumes a discount exists: the default is NO_VOLUME_DISCOUNT.
//
// No percentage shown to students is hardcoded: every figure comes from these functions.

import { PriceTier } from './types';

// ---------------------------------------------------------------------------
// Existing tier helpers (unchanged behaviour)
// ---------------------------------------------------------------------------

export function calculatePriceForCount(
  count: number,
  tiers: PriceTier[]
): number {
  const sorted = [...tiers].sort((a, b) => b.minStudents - a.minStudents);
  const tier = sorted.find(t => count >= t.minStudents) || sorted[sorted.length - 1];
  return tier.pricePerPerson;
}

export function calculateTotalForItems(
  items: Array<{ priceSnapshot: number; quantity: number }>
): number {
  return items.reduce((sum, item) => sum + item.priceSnapshot * item.quantity, 0);
}

// ---------------------------------------------------------------------------
// Savings types
// ---------------------------------------------------------------------------

export type DiscountFunder = 'restaurant' | 'swiggy' | 'none';

export interface VolumeDiscountTier {
  minStudents: number;
  /** Percent off the item total, 0-100. */
  percentOff: number;
}

export interface VolumeDiscountConfig {
  tiers: VolumeDiscountTier[];
  discountFundedBy: DiscountFunder;
}

/** The default everywhere: no money off the food, so none is claimed. */
export const NO_VOLUME_DISCOUNT: VolumeDiscountConfig = Object.freeze({
  tiers: [],
  discountFundedBy: 'none',
}) as VolumeDiscountConfig;

const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

export interface SharedDeliverySavings {
  /** Delivery share a student pays ordering alone (the minStudents = 1 tier, else the highest tier price). */
  soloDeliveryFee: number;
  /** Delivery share at the current group size. */
  deliveryShare: number;
  /** soloDeliveryFee - deliveryShare, never negative. */
  savingPerPerson: number;
  /** Saving as a % of the solo fee, computed (0 when the solo fee is 0). */
  savingPercent: number;
}

/** Shared delivery saving, computed from the drop's own tiers. */
export function sharedDeliverySavings(tiers: PriceTier[], count: number): SharedDeliverySavings {
  if (!tiers.length) {
    return { soloDeliveryFee: 0, deliveryShare: 0, savingPerPerson: 0, savingPercent: 0 };
  }
  const solo = tiers.find(t => t.minStudents <= 1)?.pricePerPerson
    ?? Math.max(...tiers.map(t => t.pricePerPerson));
  // At least one student is always counted (the one viewing / joining).
  const share = calculatePriceForCount(Math.max(1, count), tiers);
  const saving = Math.max(0, solo - share);
  return {
    soloDeliveryFee: round2(solo),
    deliveryShare: round2(share),
    savingPerPerson: round2(saving),
    savingPercent: solo > 0 ? round2((saving / solo) * 100) : 0,
  };
}

export interface VolumeDiscountResult {
  percentOff: number;
  amount: number;
  discountFundedBy: DiscountFunder;
}

/** Volume discount on the item total. 'none' as funder always means ₹0. */
export function volumeDiscount(
  itemTotal: number,
  count: number,
  config: VolumeDiscountConfig = NO_VOLUME_DISCOUNT
): VolumeDiscountResult {
  if (config.discountFundedBy === 'none' || !config.tiers.length || itemTotal <= 0) {
    return { percentOff: 0, amount: 0, discountFundedBy: config.discountFundedBy };
  }
  const tier = [...config.tiers]
    .sort((a, b) => b.minStudents - a.minStudents)
    .find(t => count >= t.minStudents);
  const pct = Math.min(100, Math.max(0, tier?.percentOff ?? 0));
  return { percentOff: pct, amount: round2((itemTotal * pct) / 100), discountFundedBy: config.discountFundedBy };
}

export function validateVolumeDiscount(config: VolumeDiscountConfig): { valid: boolean; error?: string } {
  for (const t of config.tiers) {
    if (!Number.isFinite(t.percentOff) || t.percentOff < 0 || t.percentOff > 100) {
      return { valid: false, error: 'percentOff must be between 0 and 100' };
    }
    if (!Number.isInteger(t.minStudents) || t.minStudents < 1) {
      return { valid: false, error: 'minStudents must be a whole number of at least 1' };
    }
  }
  if (config.discountFundedBy === 'none' && config.tiers.some(t => t.percentOff > 0)) {
    return { valid: false, error: "A discount needs a funder: set discountFundedBy to 'restaurant' or 'swiggy'" };
  }
  return { valid: true };
}

// ---------------------------------------------------------------------------
// Breakdown shown on the drop page, the cart and the confirmation page
// ---------------------------------------------------------------------------

export interface PriceBreakdown {
  /** null when items aren't chosen yet (drop page). */
  itemTotal: number | null;
  delivery: SharedDeliverySavings;
  discount: VolumeDiscountResult;
  /** itemTotal + deliveryShare - discount; null when itemTotal is null. */
  finalPayable: number | null;
}

export function priceBreakdown(args: {
  itemTotal: number | null;
  tiers: PriceTier[];
  count: number;
  discount?: VolumeDiscountConfig;
  /** A delivery share already locked at join time (confirmation page). */
  lockedDeliveryShare?: number;
}): PriceBreakdown {
  const { itemTotal, tiers, count, discount = NO_VOLUME_DISCOUNT, lockedDeliveryShare } = args;
  let delivery = sharedDeliverySavings(tiers, count);
  if (lockedDeliveryShare != null) {
    const saving = Math.max(0, delivery.soloDeliveryFee - lockedDeliveryShare);
    delivery = {
      ...delivery,
      deliveryShare: round2(lockedDeliveryShare),
      savingPerPerson: round2(saving),
      savingPercent: delivery.soloDeliveryFee > 0 ? round2((saving / delivery.soloDeliveryFee) * 100) : 0,
    };
  }
  const disc = volumeDiscount(itemTotal ?? 0, count, discount);
  return {
    itemTotal: itemTotal == null ? null : round2(itemTotal),
    delivery,
    discount: itemTotal == null ? { ...disc, amount: 0 } : disc,
    finalPayable: itemTotal == null ? null : round2(Math.max(0, itemTotal + delivery.deliveryShare - disc.amount)),
  };
}

/** Parse a drop's priceTiers JSON defensively. */
export function parsePriceTiers(value: unknown): PriceTier[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((t: any) => ({ minStudents: Number(t?.minStudents), pricePerPerson: Number(t?.pricePerPerson) }))
    .filter(t => Number.isFinite(t.minStudents) && Number.isFinite(t.pricePerPerson));
}
