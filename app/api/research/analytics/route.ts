import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    // Fetch drops with memberships and order items
    const drops = await prisma.drop.findMany({
      include: {
        memberships: {
          include: {
            orderItems: {
              include: {
                menuItem: true,
              },
            },
          },
        },
        restaurant: {
          select: {
            name: true,
          },
        },
      },
    });

    // Calculate GMV (sum of all order items)
    let totalGMV = 0;
    let totalOrders = 0;
    const revenueByRestaurant: Record<string, { revenue: number; orders: number }> = {};

    drops.forEach((drop) => {
      drop.memberships.forEach((membership) => {
        membership.orderItems.forEach((item) => {
          const itemTotal = item.menuItem.basePrice * item.quantity;
          totalGMV += itemTotal;
          totalOrders++;

          const restaurantName = drop.restaurant.name;
          if (!revenueByRestaurant[restaurantName]) {
            revenueByRestaurant[restaurantName] = { revenue: 0, orders: 0 };
          }
          revenueByRestaurant[restaurantName].revenue += itemTotal;
          revenueByRestaurant[restaurantName].orders++;
        });
      });
    });

    const avgOrderValue = totalOrders > 0 ? totalGMV / totalOrders : 0;

    // Count unique students
    const uniqueStudents = new Set(
      drops.flatMap((d) => d.memberships.map((m) => m.studentAlias))
    );
    const totalStudents = uniqueStudents.size;

    // Drops by status
    const dropsByStatus: Record<string, number> = {};
    drops.forEach((drop) => {
      dropsByStatus[drop.status] = (dropsByStatus[drop.status] || 0) + 1;
    });

    // Success rate (locked or fulfilled / total)
    const successfulDrops = drops.filter((d) =>
      ['LOCKED', 'FULFILLED', 'READY_FOR_PICKUP'].includes(d.status)
    ).length;
    const totalRelevantDrops = drops.filter((d) =>
      ['ACTIVE', 'LOCKED', 'FULFILLED', 'READY_FOR_PICKUP'].includes(d.status)
    ).length;
    const successRate = totalRelevantDrops > 0 
      ? (successfulDrops / totalRelevantDrops) * 100 
      : 0;

    // Participation trend (joins/leaves by date)
    const events = await prisma.dropEvent.findMany({
      where: {
        type: {
          in: ['JOINED', 'LEFT'],
        },
      },
      orderBy: {
        createdAt: 'asc',
      },
    });

    const participationByDate: Record<string, { joins: number; leaves: number }> = {};
    events.forEach((event) => {
      const date = event.createdAt.toISOString().split('T')[0];
      if (!participationByDate[date]) {
        participationByDate[date] = { joins: 0, leaves: 0 };
      }
      if (event.type === 'JOINED') {
        participationByDate[date].joins++;
      } else if (event.type === 'LEFT') {
        participationByDate[date].leaves++;
      }
    });

    const participationTrend = Object.entries(participationByDate).map(
      ([date, counts]) => ({
        date,
        ...counts,
      })
    );

    return NextResponse.json({
      totalGMV,
      avgOrderValue,
      successRate,
      totalStudents,
      dropsByStatus: Object.entries(dropsByStatus).map(([status, count]) => ({
        status,
        count,
      })),
      participationTrend,
      revenueByRestaurant: Object.entries(revenueByRestaurant).map(
        ([restaurant, data]) => ({
          restaurant,
          ...data,
        })
      ),
    });
  } catch (error) {
    console.error('Failed to fetch analytics:', error);
    return NextResponse.json(
      { error: 'Failed to fetch analytics' },
      { status: 500 }
    );
  }
}
