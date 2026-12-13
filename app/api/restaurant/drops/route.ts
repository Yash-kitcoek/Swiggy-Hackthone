import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { processExpiredDrops } from '@/lib/drop-expiry';
import { getClock } from '@/lib/clock';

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

    // Drops that filled up and passed their cutoff become CONFIRMED here, so a new
    // batch reaches the kitchen even if no student has loaded the drops list since.
    try {
      await processExpiredDrops(prisma, getClock());
    } catch (error) {
      console.error('Lazy expiry failed:', error);
    }

    // Fetch drops for this restaurant that are CONFIRMED, PREPARING, or READY
    const drops = await prisma.drop.findMany({
      where: {
        restaurantId,
        status: {
          in: ['CONFIRMED', 'PREPARING', 'READY'],
        },
        // A batch with nobody in it has nothing to cook or hand over.
        memberships: { some: {} },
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
