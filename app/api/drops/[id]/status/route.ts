import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { createDropStateMachine } from '@/lib/drop-state-machine';
import { getClock } from '@/lib/clock';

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

    // Calculate current state
    const stateMachine = createDropStateMachine(drop, getClock());
    const nextState = stateMachine.computeNextState();
    const pricing = stateMachine.getCurrentPricing();
    const canJoin = stateMachine.canJoin();
    const canLeave = stateMachine.canLeave();

    // Update status if changed
    if (nextState !== drop.status) {
      await prisma.$transaction([
        prisma.drop.update({
          where: { id },
          data: { status: nextState },
        }),
        prisma.event.create({
          data: {
            type: nextState.toLowerCase(),
            dropId: id,
            metadata: {
              previousStatus: drop.status,
              currentCount: drop.currentCount,
            },
          },
        }),
      ]);
    }

    return NextResponse.json({
      success: true,
      data: {
        currentCount: drop.currentCount,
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
