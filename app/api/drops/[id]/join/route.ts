import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { z } from 'zod';
import { createDropStateMachine } from '@/lib/drop-state-machine';
import { getClock } from '@/lib/clock';
import { randomBytes } from 'crypto';

function generatePickupCode(): string {
  // Generate a 6-character alphanumeric code
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // Excluding similar characters
  let code = '';
  const bytes = randomBytes(6);
  for (let i = 0; i < 6; i++) {
    code += chars[bytes[i] % chars.length];
  }
  return code;
}

const joinSchema = z.object({
  studentName: z.string().min(1, 'Name is required'),
  items: z.record(z.string(), z.number().int().positive()),
  dietaryNote: z.string().optional(),
});

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: dropId } = await params;
    const body = await request.json();
    const validated = joinSchema.parse(body);

    // Generate student ID (simulated - in production would come from auth)
    const studentId = `sim_${Date.now()}_${randomBytes(4).toString('hex')}`;
    const idempotencyKey = `join_${dropId}_${studentId}_${Date.now()}`;

    // Use transaction for atomic join
    const result = await prisma.$transaction(async (tx) => {
      // 1. Fetch drop with lock
      const drop = await tx.drop.findUnique({
        where: { id: dropId },
        include: {
          restaurant: {
            include: {
              menuItems: true,
            },
          },
        },
      });

      if (!drop) {
        throw new Error('Drop not found');
      }

      // 2. Validate using state machine
      const stateMachine = createDropStateMachine(drop, getClock());
      const canJoin = stateMachine.canJoin();

      if (!canJoin.allowed) {
        throw new Error(canJoin.reason || 'Cannot join this drop');
      }

      // 3. Check for duplicate
      const existing = await tx.membership.findUnique({
        where: {
          dropId_studentId: {
            dropId,
            studentId,
          },
        },
      });

      if (existing) {
        throw new Error('You have already joined this drop');
      }

      // 4. Calculate pricing
      const pricing = stateMachine.getCurrentPricing();
      const pricePerPerson = pricing.currentPrice;

      // 5. Generate student alias
      const membershipCount = await tx.membership.count({
        where: { dropId },
      });
      const studentAlias = `Student ${String.fromCharCode(65 + membershipCount)}`;

      // 6. Create membership
      const membership = await tx.membership.create({
        data: {
          dropId,
          studentId,
          studentAlias,
          priceSnapshot: pricePerPerson,
          dietaryNote: validated.dietaryNote,
          idempotencyKey,
          paymentId: `sim_pay_${Date.now()}`, // Simulated payment
          pickupCode: generatePickupCode(), // Generate pickup code immediately
        },
      });

      // 7. Create order items
      const orderItems = await Promise.all(
        Object.entries(validated.items).map(async ([itemId, quantity]) => {
          const menuItem = drop.restaurant.menuItems.find(i => i.id === itemId);
          if (!menuItem) {
            throw new Error(`Menu item ${itemId} not found`);
          }

          return tx.orderItem.create({
            data: {
              membershipId: membership.id,
              menuItemId: itemId,
              quantity,
              priceSnapshot: menuItem.basePrice,
            },
          });
        })
      );

      // 8. Update drop count
      const updatedDrop = await tx.drop.update({
        where: { id: dropId },
        data: {
          currentCount: { increment: 1 },
        },
      });

      // 9. Check if threshold reached
      const newStateMachine = createDropStateMachine(updatedDrop, getClock());
      const newState = newStateMachine.computeNextState();

      let thresholdReached = false;
      if (newState === 'THRESHOLD_REACHED' && drop.status === 'OPEN') {
        await tx.drop.update({
          where: { id: dropId },
          data: { status: 'THRESHOLD_REACHED' },
        });

        await tx.event.create({
          data: {
            type: 'threshold_reached',
            dropId,
            metadata: {
              count: updatedDrop.currentCount,
              threshold: drop.threshold,
            },
          },
        });

        thresholdReached = true;
      }

      // 10. Log join event
      await tx.event.create({
        data: {
          type: 'joined',
          dropId,
          studentId,
          metadata: {
            membershipId: membership.id,
            itemCount: Object.keys(validated.items).length,
            priceSnapshot: pricePerPerson,
          },
        },
      });

      return {
        membership,
        orderItems,
        thresholdReached,
        newCount: updatedDrop.currentCount,
      };
    });

    return NextResponse.json({
      success: true,
      data: {
        membershipId: result.membership.id,
        // The student's private id for this device (needed to leave the drop later).
        // Kept in the response body only, never in a URL.
        studentId: result.membership.studentId,
        studentAlias: result.membership.studentAlias,
        pricePerPerson: result.membership.priceSnapshot,
        thresholdReached: result.thresholdReached,
        newCount: result.newCount,
      },
      message: result.thresholdReached
        ? 'Joined successfully! Threshold reached! 🎉'
        : 'Joined successfully!',
    });
  } catch (error) {
    console.error('Error joining drop:', error);

    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, error: 'Invalid request data', details: error.errors },
        { status: 400 }
      );
    }

    if (error instanceof Error) {
      return NextResponse.json(
        { success: false, error: error.message },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { success: false, error: 'Failed to join drop' },
      { status: 500 }
    );
  }
}
