import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { z } from 'zod';
import { createDropStateMachine } from '@/lib/drop-state-machine';
import { getClock } from '@/lib/clock';

const leaveSchema = z.object({
  membershipId: z.string(),
  studentId: z.string(),
});

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: dropId } = await params;
    const body = await request.json();
    const validated = leaveSchema.parse(body);

    // Use transaction for atomic operation
    const result = await prisma.$transaction(async (tx) => {
      // 1. Fetch drop with lock
      const drop = await tx.drop.findUnique({
        where: { id: dropId },
      });

      if (!drop) {
        throw new Error('Drop not found');
      }

      // 2. Validate using state machine
      const stateMachine = createDropStateMachine(drop, getClock());
      const canLeave = stateMachine.canLeave();

      if (!canLeave.allowed) {
        throw new Error(canLeave.reason || 'Cannot leave this drop');
      }

      // 3. Find membership
      const membership = await tx.membership.findUnique({
        where: { id: validated.membershipId },
        include: {
          orderItems: true,
        },
      });

      if (!membership) {
        throw new Error('Membership not found');
      }

      if (membership.dropId !== dropId || membership.studentId !== validated.studentId) {
        throw new Error('Invalid membership');
      }

      // 4. Delete order items
      await tx.orderItem.deleteMany({
        where: { membershipId: membership.id },
      });

      // 5. Delete membership
      await tx.membership.delete({
        where: { id: membership.id },
      });

      // 6. Update drop count
      const updatedDrop = await tx.drop.update({
        where: { id: dropId },
        data: {
          currentCount: { decrement: 1 },
        },
      });

      // 7. Check if status should change
      const newStateMachine = createDropStateMachine(updatedDrop, getClock());
      const newState = newStateMachine.computeNextState();

      if (newState !== updatedDrop.status) {
        await tx.drop.update({
          where: { id: dropId },
          data: { status: newState },
        });
      }

      // 8. Log event
      await tx.event.create({
        data: {
          type: 'left',
          dropId,
          studentId: validated.studentId,
          metadata: {
            membershipId: membership.id,
            newCount: updatedDrop.currentCount - 1,
          },
        },
      });

      return {
        newCount: updatedDrop.currentCount - 1,
        newStatus: newState,
      };
    });

    return NextResponse.json({
      success: true,
      data: result,
      message: 'Successfully left the drop',
    });
  } catch (error) {
    console.error('Error leaving drop:', error);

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
      { success: false, error: 'Failed to leave drop' },
      { status: 500 }
    );
  }
}
