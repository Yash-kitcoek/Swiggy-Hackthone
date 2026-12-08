/**
 * Tests for Edge Cases (Phase 3)
 */

import { DropStateMachine } from '../lib/drop-state-machine';
import { useMockClock, useRealClock } from '../lib/clock';
import { simulateRefund, calculateRefundAmount, getRefundMessage } from '../lib/refund';

describe('Edge Case: Threshold Not Met at Cutoff', () => {
  it('should mark drop as EXPIRED when cutoff passed without threshold', () => {
    const mockClock = useMockClock(new Date('2024-01-01T12:00:00Z'));
    
    const stateMachine = new DropStateMachine({
      threshold: 5,
      capacity: 20,
      cutoffAt: new Date('2024-01-01T13:00:00Z'),
      pickupAt: new Date('2024-01-01T14:00:00Z'),
      pickupDeadline: new Date('2024-01-01T15:00:00Z'),
      priceTiers: [
        { minStudents: 1, pricePerPerson: 200 },
        { minStudents: 5, pricePerPerson: 180 },
      ],
      currentCount: 3, // Below threshold
      status: 'OPEN',
    }, mockClock);

    // Before cutoff
    expect(stateMachine.computeNextState()).toBe('OPEN');

    // After cutoff
    mockClock.advanceToDate(new Date('2024-01-01T13:01:00Z'));
    expect(stateMachine.computeNextState()).toBe('EXPIRED');

    useRealClock();
  });

  it('should NOT expire if threshold met', () => {
    const mockClock = useMockClock(new Date('2024-01-01T12:00:00Z'));
    
    const stateMachine = new DropStateMachine({
      threshold: 5,
      capacity: 20,
      cutoffAt: new Date('2024-01-01T13:00:00Z'),
      pickupAt: new Date('2024-01-01T14:00:00Z'),
      pickupDeadline: new Date('2024-01-01T15:00:00Z'),
      priceTiers: [
        { minStudents: 1, pricePerPerson: 200 },
        { minStudents: 5, pricePerPerson: 180 },
      ],
      currentCount: 5, // Exactly at threshold
      status: 'OPEN',
    }, mockClock);

    // After cutoff, should transition to CONFIRMED not EXPIRED
    mockClock.advanceToDate(new Date('2024-01-01T13:01:00Z'));
    expect(stateMachine.computeNextState()).not.toBe('EXPIRED');

    useRealClock();
  });

  it('should simulate refund for expired drop', async () => {
    const refund = await simulateRefund('membership123', 180, 'drop_expired');

    expect(refund.refundId).toMatch(/^ref_/);
    expect(refund.amount).toBe(180);
    expect(refund.reason).toBe('drop_expired');
    expect(refund.status).toBe('processed');
    expect(refund.processedAt).toBeInstanceOf(Date);
  });

  it('should calculate correct refund amount', () => {
    const amount = calculateRefundAmount(180, 3);
    expect(amount).toBe(540); // 180 * 3
  });

  it('should provide user-friendly refund message', () => {
    const message = getRefundMessage('drop_expired');
    expect(message).toContain('did not reach the minimum threshold');
    expect(message).toContain('full refund');
  });
});

describe('Edge Case: Join After Cutoff', () => {
  it('should reject join after cutoff time', () => {
    const mockClock = useMockClock(new Date('2024-01-01T13:01:00Z')); // After cutoff
    
    const stateMachine = new DropStateMachine({
      threshold: 5,
      capacity: 20,
      cutoffAt: new Date('2024-01-01T13:00:00Z'),
      pickupAt: new Date('2024-01-01T14:00:00Z'),
      pickupDeadline: new Date('2024-01-01T15:00:00Z'),
      priceTiers: [{ minStudents: 1, pricePerPerson: 200 }],
      currentCount: 3,
      status: 'OPEN',
    }, mockClock);

    const result = stateMachine.canJoin();
    
    expect(result.allowed).toBe(false);
    expect(result.reason).toBe('Drop has closed');

    useRealClock();
  });

  it('should allow join before cutoff', () => {
    const mockClock = useMockClock(new Date('2024-01-01T12:59:00Z')); // Before cutoff
    
    const stateMachine = new DropStateMachine({
      threshold: 5,
      capacity: 20,
      cutoffAt: new Date('2024-01-01T13:00:00Z'),
      pickupAt: new Date('2024-01-01T14:00:00Z'),
      pickupDeadline: new Date('2024-01-01T15:00:00Z'),
      priceTiers: [{ minStudents: 1, pricePerPerson: 200 }],
      currentCount: 3,
      status: 'OPEN',
    }, mockClock);

    const result = stateMachine.canJoin();
    
    expect(result.allowed).toBe(true);

    useRealClock();
  });
});

describe('Edge Case: Capacity Exceeded', () => {
  it('should reject join when at capacity', () => {
    const stateMachine = new DropStateMachine({
      threshold: 5,
      capacity: 10,
      cutoffAt: new Date(Date.now() + 3600000),
      pickupAt: new Date(Date.now() + 7200000),
      pickupDeadline: new Date(Date.now() + 10800000),
      priceTiers: [{ minStudents: 1, pricePerPerson: 200 }],
      currentCount: 10, // At capacity
      status: 'OPEN',
    });

    const result = stateMachine.canJoin();
    
    expect(result.allowed).toBe(false);
    expect(result.reason).toBe('Drop is at capacity');
  });

  it('should allow join when below capacity', () => {
    const stateMachine = new DropStateMachine({
      threshold: 5,
      capacity: 10,
      cutoffAt: new Date(Date.now() + 3600000),
      pickupAt: new Date(Date.now() + 7200000),
      pickupDeadline: new Date(Date.now() + 10800000),
      priceTiers: [{ minStudents: 1, pricePerPerson: 200 }],
      currentCount: 9, // Below capacity
      status: 'OPEN',
    });

    const result = stateMachine.canJoin();
    
    expect(result.allowed).toBe(true);
  });
});

describe('Edge Case: Wrong Drop Status', () => {
  it('should reject join when drop is CONFIRMED', () => {
    const stateMachine = new DropStateMachine({
      threshold: 5,
      capacity: 20,
      cutoffAt: new Date(Date.now() + 3600000),
      pickupAt: new Date(Date.now() + 7200000),
      pickupDeadline: new Date(Date.now() + 10800000),
      priceTiers: [{ minStudents: 1, pricePerPerson: 200 }],
      currentCount: 5,
      status: 'CONFIRMED',
    });

    const result = stateMachine.canJoin();
    
    expect(result.allowed).toBe(false);
    expect(result.reason).toBe('Drop is not accepting joins');
  });

  it('should reject join when drop is EXPIRED', () => {
    const stateMachine = new DropStateMachine({
      threshold: 5,
      capacity: 20,
      cutoffAt: new Date(Date.now() - 3600000),
      pickupAt: new Date(Date.now() + 3600000),
      pickupDeadline: new Date(Date.now() + 7200000),
      priceTiers: [{ minStudents: 1, pricePerPerson: 200 }],
      currentCount: 2,
      status: 'EXPIRED',
    });

    const result = stateMachine.canJoin();
    
    expect(result.allowed).toBe(false);
    expect(result.reason).toBe('Drop is not accepting joins');
  });

  it('should allow join when drop is THRESHOLD_REACHED', () => {
    const stateMachine = new DropStateMachine({
      threshold: 5,
      capacity: 20,
      cutoffAt: new Date(Date.now() + 3600000),
      pickupAt: new Date(Date.now() + 7200000),
      pickupDeadline: new Date(Date.now() + 10800000),
      priceTiers: [{ minStudents: 1, pricePerPerson: 200 }],
      currentCount: 5,
      status: 'THRESHOLD_REACHED',
    });

    const result = stateMachine.canJoin();
    
    expect(result.allowed).toBe(true);
  });
});

describe('Edge Case: Pickup Deadline Expiry', () => {
  it('should mark drop as EXPIRED when pickup deadline passed', () => {
    const mockClock = useMockClock(new Date('2024-01-01T16:00:00Z')); // After pickup deadline
    
    const stateMachine = new DropStateMachine({
      threshold: 5,
      capacity: 20,
      cutoffAt: new Date('2024-01-01T13:00:00Z'),
      pickupAt: new Date('2024-01-01T14:00:00Z'),
      pickupDeadline: new Date('2024-01-01T15:00:00Z'),
      priceTiers: [{ minStudents: 1, pricePerPerson: 200 }],
      currentCount: 10,
      status: 'READY',
    }, mockClock);

    expect(stateMachine.computeNextState()).toBe('EXPIRED');

    useRealClock();
  });

  it('should NOT expire before pickup deadline', () => {
    const mockClock = useMockClock(new Date('2024-01-01T14:30:00Z')); // Before deadline
    
    const stateMachine = new DropStateMachine({
      threshold: 5,
      capacity: 20,
      cutoffAt: new Date('2024-01-01T13:00:00Z'),
      pickupAt: new Date('2024-01-01T14:00:00Z'),
      pickupDeadline: new Date('2024-01-01T15:00:00Z'),
      priceTiers: [{ minStudents: 1, pricePerPerson: 200 }],
      currentCount: 10,
      status: 'READY',
    }, mockClock);

    expect(stateMachine.computeNextState()).toBe('READY');

    useRealClock();
  });
});

describe('Edge Case: Leave After Confirmation', () => {
  it('should reject leave after drop is CONFIRMED', () => {
    const stateMachine = new DropStateMachine({
      threshold: 5,
      capacity: 20,
      cutoffAt: new Date(Date.now() - 3600000),
      pickupAt: new Date(Date.now() + 3600000),
      pickupDeadline: new Date(Date.now() + 7200000),
      priceTiers: [{ minStudents: 1, pricePerPerson: 200 }],
      currentCount: 5,
      status: 'CONFIRMED',
    });

    const result = stateMachine.canLeave();
    
    expect(result.allowed).toBe(false);
    expect(result.reason).toBe('Cannot leave after drop is confirmed');
  });

  it('should allow leave when drop is OPEN', () => {
    const stateMachine = new DropStateMachine({
      threshold: 5,
      capacity: 20,
      cutoffAt: new Date(Date.now() + 3600000),
      pickupAt: new Date(Date.now() + 7200000),
      pickupDeadline: new Date(Date.now() + 10800000),
      priceTiers: [{ minStudents: 1, pricePerPerson: 200 }],
      currentCount: 3,
      status: 'OPEN',
    });

    const result = stateMachine.canLeave();
    
    expect(result.allowed).toBe(true);
  });
});

describe('Edge Case: Terminal States', () => {
  const terminalStates: Array<'COMPLETED' | 'EXPIRED' | 'MERGED' | 'CANCELLED'> = [
    'COMPLETED',
    'EXPIRED',
    'MERGED',
    'CANCELLED',
  ];

  terminalStates.forEach(status => {
    it(`should not transition from terminal state ${status}`, () => {
      const stateMachine = new DropStateMachine({
        threshold: 5,
        capacity: 20,
        cutoffAt: new Date(Date.now() - 3600000),
        pickupAt: new Date(Date.now() - 1800000),
        pickupDeadline: new Date(Date.now() - 900000),
        priceTiers: [{ minStudents: 1, pricePerPerson: 200 }],
        currentCount: 5,
        status,
      });

      expect(stateMachine.computeNextState()).toBe(status);
    });
  });
});

describe('Refund Messages', () => {
  it('should provide message for each refund reason', () => {
    expect(getRefundMessage('drop_expired')).toContain('did not reach');
    expect(getRefundMessage('drop_cancelled')).toContain('cancelled');
    expect(getRefundMessage('item_unavailable')).toContain('unavailable');
    expect(getRefundMessage('drop_merged')).toContain('merged');
  });
});
