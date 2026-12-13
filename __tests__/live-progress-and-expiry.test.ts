/**
 * @jest-environment node
 */
import { groupProgress, shouldPoll, thresholdJustReached } from '@/lib/live-progress';
import { processExpiredDrops, syncDropStatus } from '@/lib/drop-expiry';
const clockAt = (d: Date) => ({ now: () => new Date(d) });

describe('Live group progress', () => {
  it('shows how many more students are needed', () => {
    expect(groupProgress(5, 8)).toMatchObject({ percent: 63, studentsNeeded: 3, thresholdReached: false, label: '3 more students needed' });
    expect(groupProgress(7, 8).label).toBe('1 more student needed');
  });

  it('flips to threshold reached and caps the bar at 100%', () => {
    expect(groupProgress(8, 8)).toMatchObject({ percent: 100, studentsNeeded: 0, thresholdReached: true, label: 'Threshold reached' });
    expect(groupProgress(12, 8).percent).toBe(100);
  });

  it('detects the moment a poll crosses the threshold, once', () => {
    expect(thresholdJustReached(7, 8, 8)).toBe(true);
    expect(thresholdJustReached(8, 9, 8)).toBe(false);
    expect(thresholdJustReached(5, 6, 8)).toBe(false);
  });

  it('polls only while the drop can change and the tab is visible', () => {
    expect(shouldPoll('OPEN', 'visible')).toBe(true);
    expect(shouldPoll('THRESHOLD_REACHED', 'visible')).toBe(true);
    expect(shouldPoll('READY', 'visible')).toBe(true);
    expect(shouldPoll('OPEN', 'hidden')).toBe(false);
    for (const s of ['COMPLETED', 'EXPIRED', 'MERGED', 'CANCELLED']) expect(shouldPoll(s, 'visible')).toBe(false);
  });
});

describe('Drop expiry', () => {
  const NOW = new Date('2026-12-08T12:00:00Z');
  const at = (h: number) => new Date(NOW.getTime() + h * 3600_000);
  const base = {
    id: 'd1', status: 'OPEN', threshold: 8, capacity: 15, currentCount: 3,
    cutoffAt: at(-1), pickupAt: at(1), pickupDeadline: at(2),
    priceTiers: [{ minStudents: 1, pricePerPerson: 50 }],
  };

  function db(rows: any[] = [], updatedCount = 1) {
    return {
      drop: {
        findMany: jest.fn().mockResolvedValue(rows),
        findUnique: jest.fn().mockResolvedValue({ status: 'EXPIRED' }),
        updateMany: jest.fn().mockResolvedValue({ count: updatedCount }),
      },
      event: { create: jest.fn().mockResolvedValue({}) },
      membership: {
        findMany: jest.fn().mockResolvedValue([
          { id: 'm1', priceSnapshot: 40, orderItems: [{ priceSnapshot: 150, quantity: 2 }] },
          { id: 'm2', priceSnapshot: 40, orderItems: [] },
        ]),
      },
    } as any;
  }

  it('expires an OPEN drop past cutoff below threshold and logs one event', async () => {
    const d = db();
    expect(await syncDropStatus(d, base, clockAt(NOW))).toBe('EXPIRED');
    expect(d.drop.updateMany).toHaveBeenCalledWith({ where: { id: 'd1', status: 'OPEN' }, data: { status: 'EXPIRED' } });
    expect(d.event.create).toHaveBeenCalledTimes(1);
  });

  it('refunds everyone in full (items + share) when a drop misses its threshold', async () => {
    const d = db();
    await syncDropStatus(d, base, clockAt(NOW));
    const meta = d.event.create.mock.calls[0][0].data.metadata;
    expect(meta).toMatchObject({ reason: 'threshold_not_met', refundsIssued: 2, totalRefunded: 380 });
    expect(meta.refunds.map((r: any) => r.amount)).toEqual([340, 40]);
  });

  it('does not refund when READY food goes uncollected past the deadline', async () => {
    const d = db();
    expect(await syncDropStatus(d, { ...base, status: 'READY', currentCount: 9, pickupDeadline: at(-1) }, clockAt(NOW))).toBe('EXPIRED');
    expect(d.membership.findMany).not.toHaveBeenCalled();
    expect(d.event.create.mock.calls[0][0].data.metadata.reason).toBe('uncollected');
  });

  it('does not log twice when another request already expired the drop', async () => {
    const d = db([], 0);
    expect(await syncDropStatus(d, base, clockAt(NOW))).toBe('EXPIRED');
    expect(d.event.create).not.toHaveBeenCalled();
  });

  it('leaves a drop alone before its cutoff', async () => {
    const d = db();
    expect(await syncDropStatus(d, { ...base, cutoffAt: at(1) }, clockAt(NOW))).toBe('OPEN');
    expect(d.drop.updateMany).not.toHaveBeenCalled();
  });

  it('processes every due drop and counts expired and confirmed', async () => {
    const rows = [
      base,
      { ...base, id: 'd2', status: 'THRESHOLD_REACHED', currentCount: 9 },
    ];
    const d = db(rows);
    expect(await processExpiredDrops(d, clockAt(NOW))).toEqual({ checked: 2, expired: 1, confirmed: 1 });
  });
});
