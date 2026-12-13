/**
 * @jest-environment node
 */
import {
  NO_VOLUME_DISCOUNT,
  calculatePriceForCount,
  calculateTotalForItems,
  parsePriceTiers,
  priceBreakdown,
  sharedDeliverySavings,
  validateVolumeDiscount,
  volumeDiscount,
  type VolumeDiscountConfig,
} from '@/lib/pricing';

// Same shape as seeded drop 1: pricePerPerson is the per-student delivery share.
const TIERS = [
  { minStudents: 1, pricePerPerson: 50 },
  { minStudents: 5, pricePerPerson: 45 },
  { minStudents: 8, pricePerPerson: 40 },
  { minStudents: 12, pricePerPerson: 35 },
];

describe('Tier pricing (regression)', () => {
  it.each([
    [0, 50], [1, 50], [4, 50], [5, 45], [7, 45], [8, 40], [11, 40], [12, 35], [40, 35],
  ])('count %i -> ₹%i', (count, price) => {
    expect(calculatePriceForCount(count, TIERS)).toBe(price);
  });

  it('works with unsorted tiers', () => {
    expect(calculatePriceForCount(9, [...TIERS].reverse())).toBe(40);
  });

  it('totals items', () => {
    expect(calculateTotalForItems([{ priceSnapshot: 120, quantity: 2 }, { priceSnapshot: 60, quantity: 1 }])).toBe(300);
    expect(calculateTotalForItems([])).toBe(0);
  });
});

describe('Shared delivery savings (cost-based)', () => {
  it('is zero when ordering alone', () => {
    expect(sharedDeliverySavings(TIERS, 1)).toEqual({ soloDeliveryFee: 50, deliveryShare: 50, savingPerPerson: 0, savingPercent: 0 });
    expect(sharedDeliverySavings(TIERS, 0).savingPerPerson).toBe(0);
  });

  it('is computed from the drop tiers, not a fixed claim', () => {
    expect(sharedDeliverySavings(TIERS, 6)).toEqual({ soloDeliveryFee: 50, deliveryShare: 45, savingPerPerson: 5, savingPercent: 10 });
    expect(sharedDeliverySavings(TIERS, 12)).toEqual({ soloDeliveryFee: 50, deliveryShare: 35, savingPerPerson: 15, savingPercent: 30 });
  });

  it('handles empty tiers', () => {
    expect(sharedDeliverySavings([], 5)).toEqual({ soloDeliveryFee: 0, deliveryShare: 0, savingPerPerson: 0, savingPercent: 0 });
  });
});

describe('Volume discount', () => {
  const RESTAURANT_10: VolumeDiscountConfig = { tiers: [{ minStudents: 5, percentOff: 10 }], discountFundedBy: 'restaurant' };

  it('defaults to no discount', () => {
    expect(volumeDiscount(300, 20)).toEqual({ percentOff: 0, amount: 0, discountFundedBy: 'none' });
    expect(volumeDiscount(300, 20, NO_VOLUME_DISCOUNT).amount).toBe(0);
  });

  it('applies the tier for the group size and names the funder', () => {
    expect(volumeDiscount(300, 6, RESTAURANT_10)).toEqual({ percentOff: 10, amount: 30, discountFundedBy: 'restaurant' });
    expect(volumeDiscount(300, 4, RESTAURANT_10).amount).toBe(0);
    expect(volumeDiscount(300, 6, { ...RESTAURANT_10, discountFundedBy: 'swiggy' }).discountFundedBy).toBe('swiggy');
  });

  it("treats funder 'none' as ₹0 even if tiers are set", () => {
    expect(volumeDiscount(300, 6, { ...RESTAURANT_10, discountFundedBy: 'none' }).amount).toBe(0);
  });

  it('validates configs', () => {
    expect(validateVolumeDiscount(RESTAURANT_10).valid).toBe(true);
    expect(validateVolumeDiscount({ ...RESTAURANT_10, discountFundedBy: 'none' }).valid).toBe(false);
    expect(validateVolumeDiscount({ tiers: [{ minStudents: 5, percentOff: 120 }], discountFundedBy: 'swiggy' }).valid).toBe(false);
    expect(validateVolumeDiscount({ tiers: [{ minStudents: 0, percentOff: 5 }], discountFundedBy: 'swiggy' }).valid).toBe(false);
  });
});

describe('Price breakdown', () => {
  it('item total + delivery share − discount = final payable', () => {
    const b = priceBreakdown({
      itemTotal: 300,
      tiers: TIERS,
      count: 8,
      discount: { tiers: [{ minStudents: 5, percentOff: 10 }], discountFundedBy: 'restaurant' },
    });
    expect(b.itemTotal).toBe(300);
    expect(b.delivery.deliveryShare).toBe(40);
    expect(b.discount.amount).toBe(30);
    expect(b.finalPayable).toBe(310); // 300 + 40 − 30
  });

  it('with no discount matches the old total (items + tier price)', () => {
    const b = priceBreakdown({ itemTotal: 240, tiers: TIERS, count: 6 });
    expect(b.finalPayable).toBe(240 + calculatePriceForCount(6, TIERS));
  });

  it('uses a delivery share locked at join time', () => {
    const b = priceBreakdown({ itemTotal: 200, tiers: TIERS, count: 12, lockedDeliveryShare: 45 });
    expect(b.delivery.deliveryShare).toBe(45);
    expect(b.delivery.savingPerPerson).toBe(5);
    expect(b.finalPayable).toBe(245);
  });

  it('leaves the total open before items are chosen', () => {
    const b = priceBreakdown({ itemTotal: null, tiers: TIERS, count: 6 });
    expect(b.itemTotal).toBeNull();
    expect(b.finalPayable).toBeNull();
    expect(b.discount.amount).toBe(0);
  });

  it('rounds to paise', () => {
    const b = priceBreakdown({
      itemTotal: 99.99,
      tiers: TIERS,
      count: 5,
      discount: { tiers: [{ minStudents: 1, percentOff: 7 }], discountFundedBy: 'swiggy' },
    });
    expect(b.discount.amount).toBe(7);
    expect(b.finalPayable).toBe(137.99); // 99.99 + 45 − 7.00
  });

  it('parses tier JSON defensively', () => {
    expect(parsePriceTiers([{ minStudents: '5', pricePerPerson: 45 }, { junk: true }, null])).toEqual([{ minStudents: 5, pricePerPerson: 45 }]);
    expect(parsePriceTiers('nope')).toEqual([]);
  });
});
