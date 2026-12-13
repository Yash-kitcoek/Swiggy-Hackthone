// Drop state machine with business rules

import { DropStatus, PriceTier, CurrentPricing } from './types';
import { Clock, getClock } from './clock';

export interface DropStateConfig {
  threshold: number;
  capacity: number;
  cutoffAt: Date;
  pickupAt: Date;
  pickupDeadline: Date;
  priceTiers: PriceTier[];
  currentCount: number;
  status: DropStatus;
}

export class DropStateMachine {
  constructor(
    private config: DropStateConfig,
    private clock: Clock = getClock()
  ) {}

  // State transition rules
  canTransitionTo(newStatus: DropStatus): boolean {
    const { status } = this.config;
    
    const transitions: Record<DropStatus, DropStatus[]> = {
      OPEN: ['THRESHOLD_REACHED', 'EXPIRED', 'MERGED', 'CANCELLED'],
      THRESHOLD_REACHED: ['CONFIRMED', 'OPEN', 'EXPIRED', 'MERGED', 'CANCELLED'],
      CONFIRMED: ['PREPARING', 'CANCELLED'],
      PREPARING: ['READY', 'CANCELLED'],
      READY: ['COMPLETED', 'EXPIRED', 'CANCELLED'],
      COMPLETED: [],
      EXPIRED: [],
      MERGED: [],
      CANCELLED: [],
    };

    return transitions[status]?.includes(newStatus) ?? false;
  }

  // Check if drop should auto-transition based on time and count
  computeNextState(): DropStatus {
    const { status, threshold, currentCount, cutoffAt, pickupDeadline } = this.config;
    const now = this.clock.now();

    // Terminal states
    if (['COMPLETED', 'EXPIRED', 'MERGED', 'CANCELLED'].includes(status)) {
      return status;
    }

    // Check expiry conditions
    if (status === 'READY' && now > pickupDeadline) {
      return 'EXPIRED';
    }

    if (status === 'OPEN' && now > cutoffAt && currentCount < threshold) {
      return 'EXPIRED';
    }

    // Check threshold reached
    if (status === 'OPEN' && currentCount >= threshold) {
      return 'THRESHOLD_REACHED';
    }

    // Someone left and the drop fell back below its minimum: it is open again
    // (and, past the cutoff, it failed to fill).
    if (status === 'THRESHOLD_REACHED' && currentCount < threshold) {
      return now > cutoffAt ? 'EXPIRED' : 'OPEN';
    }

    // Auto-confirm at cutoff if threshold met
    if (status === 'THRESHOLD_REACHED' && now >= cutoffAt) {
      return 'CONFIRMED';
    }

    return status;
  }

  // Can a student join right now?
  canJoin(): { allowed: boolean; reason?: string } {
    const { status, capacity, currentCount, cutoffAt } = this.config;
    const now = this.clock.now();

    if (status !== 'OPEN' && status !== 'THRESHOLD_REACHED') {
      return { allowed: false, reason: 'Drop is not accepting joins' };
    }

    if (now >= cutoffAt) {
      return { allowed: false, reason: 'Drop has closed' };
    }

    if (currentCount >= capacity) {
      return { allowed: false, reason: 'Drop is at capacity' };
    }

    return { allowed: true };
  }

  // Can a student leave right now?
  canLeave(): { allowed: boolean; reason?: string } {
    const { status } = this.config;

    if (status === 'CONFIRMED' || status === 'PREPARING' || status === 'READY') {
      return { allowed: false, reason: 'Cannot leave after drop is confirmed' };
    }

    if (['COMPLETED', 'EXPIRED', 'MERGED', 'CANCELLED'].includes(status)) {
      return { allowed: false, reason: 'Drop has ended' };
    }

    return { allowed: true };
  }

  // Calculate current pricing based on count
  getCurrentPricing(): CurrentPricing {
    const { priceTiers, currentCount } = this.config;
    
    // Sort tiers descending by minStudents
    const sorted = [...priceTiers].sort((a, b) => b.minStudents - a.minStudents);
    
    // Find applicable tier
    const currentTier = sorted.find(t => currentCount >= t.minStudents) || sorted[sorted.length - 1];
    
    // Find next tier
    const nextTier = sorted
      .filter(t => t.minStudents > currentCount)
      .sort((a, b) => a.minStudents - b.minStudents)[0] || null;
    
    const studentsToNextTier = nextTier ? nextTier.minStudents - currentCount : null;

    return {
      currentPrice: currentTier.pricePerPerson,
      currentCount,
      nextTier,
      studentsToNextTier,
    };
  }

  // Check if drop should trigger merge offer
  shouldOfferMerge(): boolean {
    const { status, threshold, currentCount, cutoffAt } = this.config;
    const now = this.clock.now();

    // Only offer merge if close to cutoff and slightly below threshold
    if (status !== 'OPEN' && status !== 'THRESHOLD_REACHED') {
      return false;
    }

    const timeToGo = cutoffAt.getTime() - now.getTime();
    const fifteenMinutes = 15 * 60 * 1000;
    
    const gap = threshold - currentCount;
    const gapRatio = gap / threshold;

    // Offer merge if within 15 min of cutoff and gap is 10-30% of threshold
    return timeToGo <= fifteenMinutes && gapRatio > 0.1 && gapRatio <= 0.3;
  }

  // Validate price tiers
  static validatePriceTiers(tiers: PriceTier[]): { valid: boolean; error?: string } {
    if (tiers.length === 0) {
      return { valid: false, error: 'At least one price tier required' };
    }

    // Must have tier starting at 1
    if (!tiers.some(t => t.minStudents === 1)) {
      return { valid: false, error: 'Must have a tier starting at minStudents = 1' };
    }

    // Prices should decrease as minStudents increases
    const sorted = [...tiers].sort((a, b) => a.minStudents - b.minStudents);
    for (let i = 1; i < sorted.length; i++) {
      if (sorted[i].pricePerPerson >= sorted[i - 1].pricePerPerson) {
        return { valid: false, error: 'Prices must decrease with higher tiers' };
      }
    }

    return { valid: true };
  }
}

// Factory function for creating state machine from drop data
export function createDropStateMachine(drop: any, clock?: Clock): DropStateMachine {
  return new DropStateMachine(
    {
      threshold: drop.threshold,
      capacity: drop.capacity,
      cutoffAt: new Date(drop.cutoffAt),
      pickupAt: new Date(drop.pickupAt),
      pickupDeadline: new Date(drop.pickupDeadline),
      priceTiers: drop.priceTiers as PriceTier[],
      currentCount: drop.currentCount,
      status: drop.status as DropStatus,
    },
    clock
  );
}
