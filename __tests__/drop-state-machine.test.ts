// Tests for drop state machine

import { DropStateMachine } from '@/lib/drop-state-machine';
import { useMockClock, useRealClock } from '@/lib/clock';
import { DropStatus } from '@/lib/types';

describe('DropStateMachine', () => {
  afterEach(() => {
    useRealClock();
  });

  describe('State transitions', () => {
    it('allows valid transitions from OPEN', () => {
      const clock = useMockClock(new Date('2024-01-01T10:00:00Z'));
      const machine = new DropStateMachine(
        {
          threshold: 5,
          capacity: 10,
          cutoffAt: new Date('2024-01-01T12:00:00Z'),
          pickupAt: new Date('2024-01-01T13:00:00Z'),
          pickupDeadline: new Date('2024-01-01T14:00:00Z'),
          priceTiers: [{ minStudents: 1, pricePerPerson: 50 }],
          currentCount: 3,
          status: 'OPEN',
        },
        clock
      );

      expect(machine.canTransitionTo('THRESHOLD_REACHED')).toBe(true);
      expect(machine.canTransitionTo('EXPIRED')).toBe(true);
      expect(machine.canTransitionTo('MERGED')).toBe(true);
      expect(machine.canTransitionTo('CANCELLED')).toBe(true);
      expect(machine.canTransitionTo('CONFIRMED')).toBe(false);
      expect(machine.canTransitionTo('PREPARING')).toBe(false);
    });

    it('prevents invalid transitions from CONFIRMED', () => {
      const clock = useMockClock(new Date('2024-01-01T12:30:00Z'));
      const machine = new DropStateMachine(
        {
          threshold: 5,
          capacity: 10,
          cutoffAt: new Date('2024-01-01T12:00:00Z'),
          pickupAt: new Date('2024-01-01T13:00:00Z'),
          pickupDeadline: new Date('2024-01-01T14:00:00Z'),
          priceTiers: [{ minStudents: 1, pricePerPerson: 50 }],
          currentCount: 7,
          status: 'CONFIRMED',
        },
        clock
      );

      expect(machine.canTransitionTo('PREPARING')).toBe(true);
      expect(machine.canTransitionTo('CANCELLED')).toBe(true);
      expect(machine.canTransitionTo('OPEN')).toBe(false);
      expect(machine.canTransitionTo('THRESHOLD_REACHED')).toBe(false);
    });
  });

  describe('Auto state computation', () => {
    it('transitions to THRESHOLD_REACHED when count meets threshold', () => {
      const clock = useMockClock(new Date('2024-01-01T10:00:00Z'));
      const machine = new DropStateMachine(
        {
          threshold: 5,
          capacity: 10,
          cutoffAt: new Date('2024-01-01T12:00:00Z'),
          pickupAt: new Date('2024-01-01T13:00:00Z'),
          pickupDeadline: new Date('2024-01-01T14:00:00Z'),
          priceTiers: [{ minStudents: 1, pricePerPerson: 50 }],
          currentCount: 5,
          status: 'OPEN',
        },
        clock
      );

      expect(machine.computeNextState()).toBe('THRESHOLD_REACHED');
    });

    it('transitions to CONFIRMED at cutoff when threshold met', () => {
      const clock = useMockClock(new Date('2024-01-01T12:00:00Z'));
      const machine = new DropStateMachine(
        {
          threshold: 5,
          capacity: 10,
          cutoffAt: new Date('2024-01-01T12:00:00Z'),
          pickupAt: new Date('2024-01-01T13:00:00Z'),
          pickupDeadline: new Date('2024-01-01T14:00:00Z'),
          priceTiers: [{ minStudents: 1, pricePerPerson: 50 }],
          currentCount: 7,
          status: 'THRESHOLD_REACHED',
        },
        clock
      );

      expect(machine.computeNextState()).toBe('CONFIRMED');
    });

    it('transitions to EXPIRED when cutoff passed without threshold', () => {
      const clock = useMockClock(new Date('2024-01-01T12:30:00Z'));
      const machine = new DropStateMachine(
        {
          threshold: 5,
          capacity: 10,
          cutoffAt: new Date('2024-01-01T12:00:00Z'),
          pickupAt: new Date('2024-01-01T13:00:00Z'),
          pickupDeadline: new Date('2024-01-01T14:00:00Z'),
          priceTiers: [{ minStudents: 1, pricePerPerson: 50 }],
          currentCount: 3,
          status: 'OPEN',
        },
        clock
      );

      expect(machine.computeNextState()).toBe('EXPIRED');
    });

    it('transitions to EXPIRED when pickup deadline passed', () => {
      const clock = useMockClock(new Date('2024-01-01T14:30:00Z'));
      const machine = new DropStateMachine(
        {
          threshold: 5,
          capacity: 10,
          cutoffAt: new Date('2024-01-01T12:00:00Z'),
          pickupAt: new Date('2024-01-01T13:00:00Z'),
          pickupDeadline: new Date('2024-01-01T14:00:00Z'),
          priceTiers: [{ minStudents: 1, pricePerPerson: 50 }],
          currentCount: 7,
          status: 'READY',
        },
        clock
      );

      expect(machine.computeNextState()).toBe('EXPIRED');
    });
  });

  describe('Join validation', () => {
    it('allows join when drop is open and not at capacity', () => {
      const clock = useMockClock(new Date('2024-01-01T10:00:00Z'));
      const machine = new DropStateMachine(
        {
          threshold: 5,
          capacity: 10,
          cutoffAt: new Date('2024-01-01T12:00:00Z'),
          pickupAt: new Date('2024-01-01T13:00:00Z'),
          pickupDeadline: new Date('2024-01-01T14:00:00Z'),
          priceTiers: [{ minStudents: 1, pricePerPerson: 50 }],
          currentCount: 3,
          status: 'OPEN',
        },
        clock
      );

      const result = machine.canJoin();
      expect(result.allowed).toBe(true);
      expect(result.reason).toBeUndefined();
    });

    it('prevents join when at capacity', () => {
      const clock = useMockClock(new Date('2024-01-01T10:00:00Z'));
      const machine = new DropStateMachine(
        {
          threshold: 5,
          capacity: 10,
          cutoffAt: new Date('2024-01-01T12:00:00Z'),
          pickupAt: new Date('2024-01-01T13:00:00Z'),
          pickupDeadline: new Date('2024-01-01T14:00:00Z'),
          priceTiers: [{ minStudents: 1, pricePerPerson: 50 }],
          currentCount: 10,
          status: 'OPEN',
        },
        clock
      );

      const result = machine.canJoin();
      expect(result.allowed).toBe(false);
      expect(result.reason).toBe('Drop is at capacity');
    });

    it('prevents join after cutoff', () => {
      const clock = useMockClock(new Date('2024-01-01T12:30:00Z'));
      const machine = new DropStateMachine(
        {
          threshold: 5,
          capacity: 10,
          cutoffAt: new Date('2024-01-01T12:00:00Z'),
          pickupAt: new Date('2024-01-01T13:00:00Z'),
          pickupDeadline: new Date('2024-01-01T14:00:00Z'),
          priceTiers: [{ minStudents: 1, pricePerPerson: 50 }],
          currentCount: 3,
          status: 'OPEN',
        },
        clock
      );

      const result = machine.canJoin();
      expect(result.allowed).toBe(false);
      expect(result.reason).toBe('Drop has closed');
    });

    it('prevents join when drop is confirmed', () => {
      const clock = useMockClock(new Date('2024-01-01T12:30:00Z'));
      const machine = new DropStateMachine(
        {
          threshold: 5,
          capacity: 10,
          cutoffAt: new Date('2024-01-01T12:00:00Z'),
          pickupAt: new Date('2024-01-01T13:00:00Z'),
          pickupDeadline: new Date('2024-01-01T14:00:00Z'),
          priceTiers: [{ minStudents: 1, pricePerPerson: 50 }],
          currentCount: 7,
          status: 'CONFIRMED',
        },
        clock
      );

      const result = machine.canJoin();
      expect(result.allowed).toBe(false);
      expect(result.reason).toBe('Drop is not accepting joins');
    });
  });

  describe('Leave validation', () => {
    it('allows leave before drop is confirmed', () => {
      const clock = useMockClock(new Date('2024-01-01T10:00:00Z'));
      const machine = new DropStateMachine(
        {
          threshold: 5,
          capacity: 10,
          cutoffAt: new Date('2024-01-01T12:00:00Z'),
          pickupAt: new Date('2024-01-01T13:00:00Z'),
          pickupDeadline: new Date('2024-01-01T14:00:00Z'),
          priceTiers: [{ minStudents: 1, pricePerPerson: 50 }],
          currentCount: 7,
          status: 'THRESHOLD_REACHED',
        },
        clock
      );

      const result = machine.canLeave();
      expect(result.allowed).toBe(true);
    });

    it('prevents leave after drop is confirmed', () => {
      const clock = useMockClock(new Date('2024-01-01T12:30:00Z'));
      const machine = new DropStateMachine(
        {
          threshold: 5,
          capacity: 10,
          cutoffAt: new Date('2024-01-01T12:00:00Z'),
          pickupAt: new Date('2024-01-01T13:00:00Z'),
          pickupDeadline: new Date('2024-01-01T14:00:00Z'),
          priceTiers: [{ minStudents: 1, pricePerPerson: 50 }],
          currentCount: 7,
          status: 'CONFIRMED',
        },
        clock
      );

      const result = machine.canLeave();
      expect(result.allowed).toBe(false);
      expect(result.reason).toBe('Cannot leave after drop is confirmed');
    });
  });

  describe('Tiered pricing', () => {
    it('calculates current price and next tier correctly', () => {
      const clock = useMockClock(new Date('2024-01-01T10:00:00Z'));
      const machine = new DropStateMachine(
        {
          threshold: 8,
          capacity: 20,
          cutoffAt: new Date('2024-01-01T12:00:00Z'),
          pickupAt: new Date('2024-01-01T13:00:00Z'),
          pickupDeadline: new Date('2024-01-01T14:00:00Z'),
          priceTiers: [
            { minStudents: 1, pricePerPerson: 50 },
            { minStudents: 5, pricePerPerson: 45 },
            { minStudents: 8, pricePerPerson: 40 },
            { minStudents: 12, pricePerPerson: 35 },
          ],
          currentCount: 6,
          status: 'OPEN',
        },
        clock
      );

      const pricing = machine.getCurrentPricing();
      expect(pricing.currentPrice).toBe(45);
      expect(pricing.currentCount).toBe(6);
      expect(pricing.nextTier).toEqual({ minStudents: 8, pricePerPerson: 40 });
      expect(pricing.studentsToNextTier).toBe(2);
    });

    it('shows no next tier when at highest tier', () => {
      const clock = useMockClock(new Date('2024-01-01T10:00:00Z'));
      const machine = new DropStateMachine(
        {
          threshold: 8,
          capacity: 20,
          cutoffAt: new Date('2024-01-01T12:00:00Z'),
          pickupAt: new Date('2024-01-01T13:00:00Z'),
          pickupDeadline: new Date('2024-01-01T14:00:00Z'),
          priceTiers: [
            { minStudents: 1, pricePerPerson: 50 },
            { minStudents: 5, pricePerPerson: 45 },
            { minStudents: 8, pricePerPerson: 40 },
            { minStudents: 12, pricePerPerson: 35 },
          ],
          currentCount: 15,
          status: 'THRESHOLD_REACHED',
        },
        clock
      );

      const pricing = machine.getCurrentPricing();
      expect(pricing.currentPrice).toBe(35);
      expect(pricing.nextTier).toBeNull();
      expect(pricing.studentsToNextTier).toBeNull();
    });
  });

  describe('Merge offer logic', () => {
    it('offers merge when close to cutoff with small gap', () => {
      const clock = useMockClock(new Date('2024-01-01T11:50:00Z'));
      const machine = new DropStateMachine(
        {
          threshold: 10,
          capacity: 15,
          cutoffAt: new Date('2024-01-01T12:00:00Z'), // 10 min away
          pickupAt: new Date('2024-01-01T13:00:00Z'),
          pickupDeadline: new Date('2024-01-01T14:00:00Z'),
          priceTiers: [{ minStudents: 1, pricePerPerson: 50 }],
          currentCount: 8, // 80% of threshold, 20% gap
          status: 'OPEN',
        },
        clock
      );

      expect(machine.shouldOfferMerge()).toBe(true);
    });

    it('does not offer merge when gap is too large', () => {
      const clock = useMockClock(new Date('2024-01-01T11:50:00Z'));
      const machine = new DropStateMachine(
        {
          threshold: 10,
          capacity: 15,
          cutoffAt: new Date('2024-01-01T12:00:00Z'),
          pickupAt: new Date('2024-01-01T13:00:00Z'),
          pickupDeadline: new Date('2024-01-01T14:00:00Z'),
          priceTiers: [{ minStudents: 1, pricePerPerson: 50 }],
          currentCount: 5, // 50% of threshold, 50% gap - too large
          status: 'OPEN',
        },
        clock
      );

      expect(machine.shouldOfferMerge()).toBe(false);
    });

    it('does not offer merge when plenty of time left', () => {
      const clock = useMockClock(new Date('2024-01-01T10:00:00Z'));
      const machine = new DropStateMachine(
        {
          threshold: 10,
          capacity: 15,
          cutoffAt: new Date('2024-01-01T12:00:00Z'), // 2 hours away
          pickupAt: new Date('2024-01-01T13:00:00Z'),
          pickupDeadline: new Date('2024-01-01T14:00:00Z'),
          priceTiers: [{ minStudents: 1, pricePerPerson: 50 }],
          currentCount: 8,
          status: 'OPEN',
        },
        clock
      );

      expect(machine.shouldOfferMerge()).toBe(false);
    });
  });

  describe('Price tier validation', () => {
    it('validates correct price tiers', () => {
      const result = DropStateMachine.validatePriceTiers([
        { minStudents: 1, pricePerPerson: 50 },
        { minStudents: 5, pricePerPerson: 45 },
        { minStudents: 10, pricePerPerson: 40 },
      ]);

      expect(result.valid).toBe(true);
      expect(result.error).toBeUndefined();
    });

    it('rejects tiers without minStudents = 1', () => {
      const result = DropStateMachine.validatePriceTiers([
        { minStudents: 5, pricePerPerson: 50 },
        { minStudents: 10, pricePerPerson: 45 },
      ]);

      expect(result.valid).toBe(false);
      expect(result.error).toContain('tier starting at minStudents = 1');
    });

    it('rejects tiers with non-decreasing prices', () => {
      const result = DropStateMachine.validatePriceTiers([
        { minStudents: 1, pricePerPerson: 50 },
        { minStudents: 5, pricePerPerson: 50 }, // Same price
        { minStudents: 10, pricePerPerson: 45 },
      ]);

      expect(result.valid).toBe(false);
      expect(result.error).toContain('must decrease');
    });

    it('rejects empty tier array', () => {
      const result = DropStateMachine.validatePriceTiers([]);

      expect(result.valid).toBe(false);
      expect(result.error).toContain('At least one');
    });
  });
});

describe('DropStateMachine: falling back below the minimum', () => {
  afterEach(() => useRealClock());
  const make = (now: string, currentCount: number) =>
    new DropStateMachine(
      {
        threshold: 8,
        capacity: 15,
        cutoffAt: new Date('2024-01-01T12:00:00Z'),
        pickupAt: new Date('2024-01-01T13:00:00Z'),
        pickupDeadline: new Date('2024-01-01T14:00:00Z'),
        priceTiers: [{ minStudents: 1, pricePerPerson: 50 }],
        currentCount,
        status: 'THRESHOLD_REACHED',
      },
      useMockClock(new Date(now))
    );

  it('reopens when someone leaves before the cutoff', () => {
    expect(make('2024-01-01T11:00:00Z', 7).computeNextState()).toBe('OPEN');
  });

  it('expires instead of confirming if it is below the minimum at the cutoff', () => {
    expect(make('2024-01-01T12:30:00Z', 7).computeNextState()).toBe('EXPIRED');
  });

  it('still confirms at the cutoff when the minimum is met', () => {
    expect(make('2024-01-01T12:30:00Z', 8).computeNextState()).toBe('CONFIRMED');
  });
});
