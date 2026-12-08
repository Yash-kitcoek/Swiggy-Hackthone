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

    // Find membership with this pickup code
    const membership = await prisma.membership.findFirst({
      where: {
        pickupCode: pickupCode.toUpperCase(),
        drop: {
          restaurantId,
          status: {
            in: ['READY', 'COMPLETED'],
          },
        },
        collected: false, // Not already picked up
      },
      include: {
        drop: true,
      },
    });

    if (!membership) {
      return NextResponse.json(
        { error: 'Invalid pickup code or already picked up' },
        { status: 404 }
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

    return NextResponse.json({
      success: true,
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
