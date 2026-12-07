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
        restaurant: {
          include: {
            menuItems: {
              where: {
                available: true,
              },
              orderBy: {
                category: 'asc',
              },
            },
          },
        },
        pickupPoint: true,
        campus: true,
        memberships: {
          select: {
            id: true,
            studentAlias: true,
            confirmed: true,
            createdAt: true,
          },
          orderBy: {
            createdAt: 'asc',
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

    // Calculate current state using state machine
    const stateMachine = createDropStateMachine(drop, getClock());
    const nextState = stateMachine.computeNextState();
    const pricing = stateMachine.getCurrentPricing();
    const canJoin = stateMachine.canJoin();

    // Update drop status if it has changed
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

    // Log view event
    await prisma.event.create({
      data: {
        type: 'drop_viewed',
        dropId: id,
      },
    });

    return NextResponse.json({
      success: true,
      data: {
        ...drop,
        status: nextState,
        pricing,
        canJoin,
      },
    });
  } catch (error) {
    console.error('Error fetching drop:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch drop details' },
      { status: 500 }
    );
  }
}
