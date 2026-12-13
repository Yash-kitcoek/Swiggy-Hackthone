import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { createDropStateMachine } from '@/lib/drop-state-machine';
import { getClock } from '@/lib/clock';
import { syncDropStatus } from '@/lib/drop-expiry';
import { INVITE_MESSAGES, inviteRejectionFor, isValidInviteTokenFormat } from '@/lib/invite';
import type { PriceTier } from '@/lib/types';

export const dynamic = 'force-dynamic';

/**
 * GET /api/drops/invite/[token]
 *
 * Public view of a drop for someone holding its invite link. The response is built
 * field by field (never by spreading the database row), so student aliases, pickup codes,
 * memberships, payment data and internal ids other than the drop id (which the existing
 * join page needs) can never leak through it.
 */
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ token: string }> }
) {
  try {
    const { token } = await params;

    if (!isValidInviteTokenFormat(token)) {
      return notFound();
    }

    const drop = await prisma.drop.findUnique({
      where: { inviteToken: token },
      select: {
        id: true,
        name: true,
        status: true,
        threshold: true,
        capacity: true,
        currentCount: true,
        priceTiers: true,
        cutoffAt: true,
        pickupAt: true,
        pickupDeadline: true,
        restaurant: { select: { name: true, cuisine: true } },
        pickupPoint: { select: { name: true, location: true } },
      },
    });

    if (!drop) {
      return notFound();
    }

    const status = await syncDropStatus(prisma, drop, getClock());
    const rejection = inviteRejectionFor(status);

    if (rejection) {
      return NextResponse.json(
        {
          success: false,
          reason: rejection,
          error: INVITE_MESSAGES[rejection],
          data: { status },
        },
        { status: 410 }
      );
    }

    const machine = createDropStateMachine({ ...drop, status }, getClock());
    const pricing = machine.getCurrentPricing();
    const canJoin = machine.canJoin();
    const tiers = (Array.isArray(drop.priceTiers) ? (drop.priceTiers as unknown as PriceTier[]) : [])
      .map((t) => ({ minStudents: Number(t.minStudents), pricePerPerson: Number(t.pricePerPerson) }))
      .sort((a, b) => a.minStudents - b.minStudents);

    return NextResponse.json({
      success: true,
      data: {
        dropId: drop.id, // needed to open the existing /drops/[id]/join page
        name: drop.name,
        status,
        restaurant: { name: drop.restaurant.name, cuisine: drop.restaurant.cuisine },
        pickupPoint: { name: drop.pickupPoint.name, location: drop.pickupPoint.location },
        cutoffAt: drop.cutoffAt,
        pickupAt: drop.pickupAt,
        currentCount: drop.currentCount,
        threshold: drop.threshold,
        capacity: drop.capacity,
        studentsNeeded: Math.max(0, drop.threshold - drop.currentCount),
        price: {
          current: pricing.currentPrice,
          nextTier: pricing.nextTier,
          studentsToNextTier: pricing.studentsToNextTier,
          tiers,
        },
        canJoin: { allowed: canJoin.allowed, reason: canJoin.reason ?? null },
      },
    });
  } catch (error) {
    console.error('Error resolving invite:', error);
    return NextResponse.json({ success: false, error: 'Failed to load invite' }, { status: 500 });
  }
}

function notFound() {
  return NextResponse.json(
    { success: false, reason: 'invalid', error: INVITE_MESSAGES.invalid },
    { status: 404 }
  );
}
