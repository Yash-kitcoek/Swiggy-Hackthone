// Time-based drop status updates (expiry and auto-confirm at cutoff).
//
// There is no external cron. Statuses are brought up to date lazily whenever drops are
// read (GET /api/drops, GET /api/drops/[id], the status and invite endpoints) and on demand
// from the admin Demo Tools drawer ("Process expired drops").

import type { PrismaClient } from '@prisma/client';
import { createDropStateMachine } from './drop-state-machine';
import { Clock, getClock } from './clock';
import type { DropStatus } from './types';
import { simulateRefund } from './refund';

export const TERMINAL_STATUSES: DropStatus[] = ['COMPLETED', 'EXPIRED', 'MERGED', 'CANCELLED'];

export function isTerminalStatus(status: string): boolean {
  return (TERMINAL_STATUSES as string[]).includes(status);
}

type DropForSync = {
  id: string;
  status: string;
  threshold: number;
  capacity: number;
  currentCount: number;
  cutoffAt: Date | string;
  pickupAt: Date | string;
  pickupDeadline: Date | string;
  priceTiers: unknown;
};

type Db = Pick<PrismaClient, 'drop' | 'event' | 'membership'>;

/**
 * Full refund for everyone in a drop that expired: what each student paid
 * (their items plus their per-person share). Simulated via lib/refund.ts (Phase 3).
 */
async function refundExpiredDrop(db: Db, dropId: string) {
  const memberships = await db.membership.findMany({
    where: { dropId },
    select: { id: true, priceSnapshot: true, orderItems: { select: { priceSnapshot: true, quantity: true } } },
  });
  const refunds = [];
  for (const m of memberships) {
    const amount = m.priceSnapshot + m.orderItems.reduce((sum, i) => sum + i.priceSnapshot * i.quantity, 0);
    const r = await simulateRefund(m.id, amount, 'drop_expired');
    refunds.push({ membershipId: m.id, refundId: r.refundId, amount });
  }
  return refunds;
}

/**
 * Bring one drop's status up to date. Returns the status the drop now has.
 * The update is guarded on the old status, so two requests racing on the same drop
 * cannot both apply the transition or log it twice.
 */
export async function syncDropStatus(
  db: Db,
  drop: DropForSync,
  clock: Clock = getClock()
): Promise<DropStatus> {
  const next = createDropStateMachine(drop, clock).computeNextState();
  if (next === drop.status) return next;

  const updated = await db.drop.updateMany({
    where: { id: drop.id, status: drop.status as DropStatus },
    data: { status: next },
  });

  // Another request got there first: report what is stored, and don't log the event twice.
  if (updated.count === 0) {
    const fresh = await db.drop.findUnique({ where: { id: drop.id }, select: { status: true } });
    return (fresh?.status as DropStatus) ?? next;
  }

  const metadata: Record<string, unknown> = {
    previousStatus: drop.status,
    currentCount: drop.currentCount,
    source: 'lazy_sync',
  };
  if (next === 'EXPIRED' && drop.status === 'READY') {
    // Food was made but not collected in time: no automatic refund.
    metadata.reason = 'uncollected';
  } else if (next === 'EXPIRED') {
    // Missed the threshold at cutoff: nobody gets food, so everyone is refunded in full.
    const refunds = await refundExpiredDrop(db, drop.id);
    Object.assign(metadata, {
      reason: 'threshold_not_met',
      threshold: drop.threshold,
      refundsIssued: refunds.length,
      totalRefunded: refunds.reduce((sum, r) => sum + r.amount, 0),
      refunds,
    });
  }

  await db.event.create({
    data: { type: next.toLowerCase(), dropId: drop.id, metadata: metadata as object },
  });
  return next;
}

/**
 * Apply every time-based transition that is due across all drops.
 * Used lazily by GET /api/drops and by the Demo Tools "Process expired drops" button.
 */
export async function processExpiredDrops(
  db: Db,
  clock: Clock = getClock()
): Promise<{ checked: number; expired: number; confirmed: number }> {
  const now = clock.now();

  // Only drops whose cutoff or pickup deadline has passed can change on time alone.
  const candidates = await db.drop.findMany({
    where: {
      OR: [
        { status: { in: ['OPEN', 'THRESHOLD_REACHED'] }, cutoffAt: { lte: now } },
        { status: 'READY', pickupDeadline: { lt: now } },
      ],
    },
    select: {
      id: true,
      status: true,
      threshold: true,
      capacity: true,
      currentCount: true,
      cutoffAt: true,
      pickupAt: true,
      pickupDeadline: true,
      priceTiers: true,
    },
  });

  let expired = 0;
  let confirmed = 0;
  for (const drop of candidates) {
    const before = drop.status;
    const after = await syncDropStatus(db, drop, clock);
    if (after !== before && after === 'EXPIRED') expired++;
    if (after !== before && after === 'CONFIRMED') confirmed++;
  }

  return { checked: candidates.length, expired, confirmed };
}
