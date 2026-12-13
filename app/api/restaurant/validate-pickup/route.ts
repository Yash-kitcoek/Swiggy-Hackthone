import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getClock } from '@/lib/clock';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { pickupCode, restaurantId } = body;

    if (!pickupCode || !restaurantId) {
      return NextResponse.json(
        { error: 'Pickup code and restaurant ID are required' },
        { status: 400 }
      );
    }

    // Find the order with this code at this restaurant, then say exactly why it can't be handed over.
    const membership = await prisma.membership.findFirst({
      where: {
        pickupCode: String(pickupCode).trim().toUpperCase(),
        drop: { restaurantId },
      },
      include: {
        drop: true,
      },
    });

    if (!membership) {
      return NextResponse.json(
        { error: 'No order with this pickup code at this restaurant' },
        { status: 404 }
      );
    }
    if (membership.collected) {
      return NextResponse.json(
        { error: `${membership.studentAlias}'s order was already picked up` },
        { status: 409 }
      );
    }
    if (!['READY', 'COMPLETED'].includes(membership.drop.status)) {
      return NextResponse.json(
        { error: `This batch isn't ready yet. Mark it ready first (it is ${membership.drop.status.toLowerCase()}).` },
        { status: 409 }
      );
    }

    // Mark as collected
    const updatedMembership = await prisma.membership.update({
      where: { id: membership.id },
      data: { collected: true },
    });

    // Emit pickup event
    await prisma.event.create({
      data: {
        type: 'collected',
        dropId: membership.dropId,
        studentId: membership.studentId,
        metadata: {
          membershipId: membership.id,
          pickupCode: membership.pickupCode,
          studentAlias: membership.studentAlias,
        },
      },
    });

    // Last order handed over: the batch is complete.
    const remaining = await prisma.membership.count({
      where: { dropId: membership.dropId, collected: false },
    });
    if (remaining === 0 && membership.drop.status === 'READY') {
      await prisma.drop.updateMany({
        where: { id: membership.dropId, status: 'READY' },
        data: { status: 'COMPLETED' },
      });
    }

    return NextResponse.json({
      success: true,
      batchCompleted: remaining === 0,
      studentAlias: membership.studentAlias,
      collected: updatedMembership.collected,
    });
  } catch (error) {
    console.error('Failed to validate pickup code:', error);
    return NextResponse.json(
      { error: 'Failed to validate pickup code' },
      { status: 500 }
    );
  }
}
