/**
 * Menu Item Availability Management
 * 
 * Allows restaurants to mark items as unavailable.
 * Triggers replacement flow for affected orders.
 */

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { z } from 'zod';
import { requireDemoPasscode } from '@/lib/admin-auth';

const availabilitySchema = z.object({
  available: z.boolean(),
  reason: z.string().optional(),
  restaurantId: z.string(),
});

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ itemId: string }> }
) {
  // Restaurant/admin only: a student must not be able to mark items unavailable.
  const denied = requireDemoPasscode(request);
  if (denied) return denied;

  try {
    const { itemId } = await params;
    const body = await request.json();
    const validated = availabilitySchema.parse(body);

    // Update item availability
    const menuItem = await prisma.menuItem.update({
      where: {
        id: itemId,
        restaurantId: validated.restaurantId, // Verify restaurant owns this item
      },
      data: {
        available: validated.available,
      },
    });

    // If marking unavailable, find affected orders
    if (!validated.available) {
      const affectedOrders = await prisma.orderItem.findMany({
        where: {
          menuItemId: itemId,
          substituted: false,
          membership: {
            drop: {
              restaurantId: validated.restaurantId,
              status: {
                in: ['CONFIRMED', 'PREPARING'],
              },
            },
            confirmed: true,
          },
        },
        include: {
          membership: {
            include: {
              drop: true,
            },
          },
          menuItem: true,
        },
      });

      // Log unavailability event
      await prisma.event.create({
        data: {
          type: 'item_unavailable',
          metadata: {
            menuItemId: itemId,
            menuItemName: menuItem.name,
            reason: validated.reason,
            affectedOrders: affectedOrders.length,
            affectedMemberships: [...new Set(affectedOrders.map(o => o.membershipId))].length,
          },
        },
      });

      // Create support cases for affected orders
      await Promise.all(
        affectedOrders.map(order =>
          prisma.supportCase.create({
            data: {
              type: 'item_issue',
              dropId: order.membership.dropId,
              studentId: order.membership.studentId,
              description: `Item "${menuItem.name}" is no longer available. Reason: ${validated.reason || 'Not specified'}`,
              status: 'open',
            },
          })
        )
      );

      return NextResponse.json({
        success: true,
        message: `Item marked unavailable. ${affectedOrders.length} orders affected.`,
        data: {
          menuItem,
          affectedOrders: affectedOrders.length,
          affectedMemberships: [...new Set(affectedOrders.map(o => o.membershipId))].length,
        },
      });
    }

    return NextResponse.json({
      success: true,
      message: 'Item availability updated',
      data: { menuItem },
    });
  } catch (error) {
    console.error('Error updating item availability:', error);

    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, error: 'Invalid request data', details: error.errors },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { success: false, error: 'Failed to update availability' },
      { status: 500 }
    );
  }
}
