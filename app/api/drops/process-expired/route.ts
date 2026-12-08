/**
 * Process Expired Drops Endpoint
 * 
 * This endpoint should be called by a cron job every minute to:
 * 1. Find drops that passed cutoff without meeting threshold
 * 2. Mark them as EXPIRED
 * 3. Issue refunds to all participants
 * 4. Log events
 * 
 * In production, this would be triggered by a scheduler (Vercel Cron, AWS EventBridge, etc.)
 */

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getClock } from '@/lib/clock';
import { simulateRefund, getRefundMessage } from '@/lib/refund';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  try {
    const now = getClock().now();

    // Find drops that should be expired
    const dropsToExpire = await prisma.drop.findMany({
      where: {
        status: 'OPEN',
        cutoffAt: {
          lte: now,
        },
      },
      include: {
        memberships: {
          include: {
            orderItems: true,
          },
        },
      },
    });

    const results: Array<{
      dropId: string;
      dropName: string;
      expired: boolean;
      refundsIssued: number;
    }> = [];

    for (const drop of dropsToExpire) {
      // Check if threshold was met
      if (drop.currentCount >= drop.threshold) {
        // Should have transitioned to THRESHOLD_REACHED, skip
        continue;
      }

      // Process expiry in transaction
      await prisma.$transaction(async (tx) => {
        // 1. Mark drop as EXPIRED
        await tx.drop.update({
          where: { id: drop.id },
          data: { status: 'EXPIRED' },
        });

        // 2. Process refunds for all memberships
        const refunds = [];
        for (const membership of drop.memberships) {
          const itemCount = membership.orderItems.length;
          const refundAmount = membership.priceSnapshot;

          const refundSimulation = await simulateRefund(
            membership.id,
            refundAmount,
            'drop_expired'
          );

          refunds.push({
            membershipId: membership.id,
            refundId: refundSimulation.refundId,
            amount: refundAmount,
          });
        }

        // 3. Log expiry event
        await tx.event.create({
          data: {
            type: 'expired',
            dropId: drop.id,
            metadata: {
              reason: 'threshold_not_met',
              threshold: drop.threshold,
              actualCount: drop.currentCount,
              refundsIssued: refunds.length,
              totalRefunded: refunds.reduce((sum, r) => sum + r.amount, 0),
              refunds,
            },
          },
        });

        results.push({
          dropId: drop.id,
          dropName: drop.name,
          expired: true,
          refundsIssued: refunds.length,
        });
      });
    }

    return NextResponse.json({
      success: true,
      processed: results.length,
      drops: results,
    });
  } catch (error) {
    console.error('Error processing expired drops:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to process expired drops' },
      { status: 500 }
    );
  }
}

// Allow GET for manual triggering in demo mode
export async function GET(request: NextRequest) {
  // Check if demo mode
  const isDemoMode = process.env.DEMO_MODE === 'true';
  
  if (!isDemoMode) {
    return NextResponse.json(
      { error: 'GET method only available in demo mode' },
      { status: 403 }
    );
  }

  // Forward to POST handler
  return POST(request);
}
