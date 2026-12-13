import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { createDropStateMachine } from '@/lib/drop-state-machine';
import { getClock } from '@/lib/clock';
import { syncDropStatus } from '@/lib/drop-expiry';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const drop = await prisma.drop.findUnique({
      where: { id },
      include: {
        _count: {
          select: {
            memberships: true,
          },
        },
      },
    });

    if (!drop) {
      return NextResponse.json(
        { success: false, error: 'Drop not found' },
        { status: 404 }
      );
    }

    // Lazy expiry / auto-confirm (shared with the list, detail and invite endpoints)
    const nextState = await syncDropStatus(prisma, drop, getClock());
    const stateMachine = createDropStateMachine({ ...drop, status: nextState }, getClock());
    const pricing = stateMachine.getCurrentPricing();
    const canJoin = stateMachine.canJoin();
    const canLeave = stateMachine.canLeave();

    return NextResponse.json({
      success: true,
      data: {
        currentCount: drop.currentCount,
        threshold: drop.threshold,
        capacity: drop.capacity,
        cutoffAt: drop.cutoffAt,
        status: nextState,
        pricing,
        canJoin,
        canLeave,
        thresholdReached: drop.currentCount >= drop.threshold,
      },
    });
  } catch (error) {
    console.error('Error fetching drop status:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch status' },
      { status: 500 }
    );
  }
}
