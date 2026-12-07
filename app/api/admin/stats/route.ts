import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const [
      totalDrops,
      activeDrops,
      totalRestaurants,
      totalCampuses,
      recentEvents,
    ] = await Promise.all([
      prisma.drop.count(),
      prisma.drop.count({ where: { status: 'ACTIVE' } }),
      prisma.restaurant.count(),
      prisma.campus.count(),
      prisma.dropEvent.findMany({
        take: 50,
        orderBy: { createdAt: 'desc' },
        include: {
          drop: {
            select: {
              name: true,
              status: true,
            },
          },
        },
      }),
    ]);

    return NextResponse.json({
      stats: {
        totalDrops,
        activeDrops,
        totalRestaurants,
        totalCampuses,
      },
      recentEvents,
    });
  } catch (error) {
    console.error('Failed to fetch admin stats:', error);
    return NextResponse.json(
      { error: 'Failed to fetch stats' },
      { status: 500 }
    );
  }
}
