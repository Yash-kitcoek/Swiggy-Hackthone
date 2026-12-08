/**
 * Item Substitution Endpoint
 * 
 * Allows students to consent to item replacement when original is unavailable.
 * Student can either:
 * 1. Accept a suggested substitute
 * 2. Remove the item (with refund)
 */

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { z } from 'zod';
import { simulateRefund } from '@/lib/refund';

const substituteSchema = z.object({
  membershipId: z.string(),
  orderItemId: z.string(),
  action: z.enum(['substitute', 'remove']),
  substituteItemId: z.string().optional(),
});

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: dropId } = await params;
    const body = await request.json();
    const validated = substituteSchema.parse(body);

    const result = await prisma.$transaction(async (tx) => {
      // 1. Verify order item belongs to this drop
      const orderItem = await tx.orderItem.findUnique({
        where: { id: validated.orderItemId },
        include: {
          membership: {
            include: {
              drop: true,
            },
          },
          menuItem: true,
        },
      });

      if (!orderItem) {
        throw new Error('Order item not found');
      }

      if (orderItem.membership.dropId !== dropId) {
        throw new Error('Order item does not belong to this drop');
      }

      if (orderItem.membership.id !== validated.membershipId) {
        throw new Error('Order item does not belong to this membership');
      }

      if (orderItem.substituted) {
        throw new Error('Order item already substituted');
      }

      // 2. Handle substitution or removal
      if (validated.action === 'substitute') {
        if (!validated.substituteItemId) {
          throw new Error('Substitute item ID required for substitution');
        }

        // Verify substitute item exists and is from same restaurant
        const substituteItem = await tx.menuItem.findUnique({
          where: { id: validated.substituteItemId },
        });

        if (!substituteItem) {
          throw new Error('Substitute item not found');
        }

        if (substituteItem.restaurantId !== orderItem.membership.drop.restaurantId) {
          throw new Error('Substitute item must be from the same restaurant');
        }

        if (!substituteItem.available) {
          throw new Error('Substitute item is not available');
        }

        // Update order item with substitution
        await tx.orderItem.update({
          where: { id: validated.orderItemId },
          data: {
            substituted: true,
            substituteId: validated.substituteItemId,
            priceSnapshot: substituteItem.basePrice, // Update price to substitute's price
          },
        });

        // Log substitution event
        await tx.event.create({
          data: {
            type: 'item_substituted',
            dropId,
            studentId: orderItem.membership.studentId,
            metadata: {
              membershipId: validated.membershipId,
              originalItemId: orderItem.menuItemId,
              originalItemName: orderItem.menuItem.name,
              substituteItemId: validated.substituteItemId,
              substituteItemName: substituteItem.name,
              priceDifference: substituteItem.basePrice - orderItem.priceSnapshot,
            },
          },
        });

        return {
          action: 'substituted',
          message: `Item substituted: ${orderItem.menuItem.name} → ${substituteItem.name}`,
          substituteItem,
          priceDifference: substituteItem.basePrice - orderItem.priceSnapshot,
        };
      } else {
        // Remove item - delete and issue refund
        const refundAmount = orderItem.priceSnapshot * orderItem.quantity;

        await tx.orderItem.delete({
          where: { id: validated.orderItemId },
        });

        // Simulate refund
        const refund = await simulateRefund(
          validated.membershipId,
          refundAmount,
          'item_unavailable'
        );

        // Log removal event
        await tx.event.create({
          data: {
            type: 'item_removed',
            dropId,
            studentId: orderItem.membership.studentId,
            metadata: {
              membershipId: validated.membershipId,
              orderItemId: validated.orderItemId,
              itemName: orderItem.menuItem.name,
              refundAmount,
              refundId: refund.refundId,
            },
          },
        });

        return {
          action: 'removed',
          message: `Item removed: ${orderItem.menuItem.name}. Refund of ₹${refundAmount} processed.`,
          refund,
        };
      }
    });

    return NextResponse.json({
      success: true,
      data: result,
    });
  } catch (error) {
    console.error('Error substituting item:', error);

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
      { success: false, error: 'Failed to substitute item' },
      { status: 500 }
    );
  }
}
