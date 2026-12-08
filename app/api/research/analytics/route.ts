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

    // Success rate calculation
    // Define success statuses: CONFIRMED (locked in), PREPARING (being made), 
    // READY (available for pickup), COMPLETED (fully collected)
    // Exclude: EXPIRED (threshold not met), MERGED (combined into another), CANCELLED (admin stopped)
    const successfulDrops = drops.filter((d) =>
      ['CONFIRMED', 'PREPARING', 'READY', 'COMPLETED'].includes(d.status)
    ).length;
    
    // All drops except merged ones (merged drops don't represent independent attempts)
    const totalRelevantDrops = drops.filter((d) =>
      !['MERGED'].includes(d.status)
    ).length;
    
    const successRate = totalRelevantDrops > 0 
      ? (successfulDrops / totalRelevantDrops) * 100 
      : 0;

    // Participation trend (joins/leaves by date)
    // Note: Using 'Event' model, not 'dropEvent'
    const events = await prisma.event.findMany({
      where: {
        type: {
          in: ['joined', 'left'], // Event types are lowercase in schema
        },
      },
      orderBy: {
        timestamp: 'asc', // Event model uses 'timestamp', not 'createdAt'
      },
    });

    const participationByDate: Record<string, { joins: number; leaves: number }> = {};
    events.forEach((event) => {
      const date = event.timestamp.toISOString().split('T')[0];
      if (!participationByDate[date]) {
        participationByDate[date] = { joins: 0, leaves: 0 };
      }
      if (event.type === 'joined') {
        participationByDate[date].joins++;
      } else if (event.type === 'left') {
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
