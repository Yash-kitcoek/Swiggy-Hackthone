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
            // No membership id: it is what lets a student change their own order
            // (substitute-item), so it must never be public.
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

    // Lazy expiry / auto-confirm (shared with the list, status and invite endpoints)
    const nextState = await syncDropStatus(prisma, drop, getClock());
    const stateMachine = createDropStateMachine({ ...drop, status: nextState }, getClock());
    const pricing = stateMachine.getCurrentPricing();
    const canJoin = stateMachine.canJoin();

    // Log view event
    await prisma.event.create({
      data: {
        type: 'drop_viewed',
        dropId: id,
      },
    });

    const { inviteToken: _inviteToken, ...dropWithoutToken } = drop;

    return NextResponse.json({
      success: true,
      data: {
        ...dropWithoutToken,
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
