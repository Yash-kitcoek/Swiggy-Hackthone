import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const restaurantId = searchParams.get('restaurantId');

    if (!restaurantId) {
      return NextResponse.json(
        { error: 'Restaurant ID is required' },
        { status: 400 }
      );
    }

    // Fetch drops for this restaurant that are LOCKED, FULFILLED, or READY_FOR_PICKUP
    const drops = await prisma.drop.findMany({
      where: {
        restaurantId,
        status: {
          in: ['LOCKED', 'FULFILLED', 'READY_FOR_PICKUP'],
        },
      },
      include: {
        pickupPoint: {
          select: {
            name: true,
            location: true,
          },
        },
        memberships: {
          include: {
            orderItems: {
              include: {
                menuItem: {
                  select: {
                    name: true,
                    category: true,
                  },
                },
              },
            },
          },
        },
      },
      orderBy: {
        pickupAt: 'asc',
      },
    });

    return NextResponse.json({ drops });
  } catch (error) {
    console.error('Failed to fetch restaurant drops:', error);
    return NextResponse.json(
      { error: 'Failed to fetch drops' },
      { status: 500 }
    );
  }
}
