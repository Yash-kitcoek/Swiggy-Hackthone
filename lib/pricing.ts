// Tiered pricing calculations

import { PriceTier } from './types';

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
