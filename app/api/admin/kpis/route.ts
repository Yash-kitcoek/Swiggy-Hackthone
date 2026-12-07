import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    // Count events by type
    const [
      joinEvents,
      leaveEvents,
      lockEvents,
      fulfillEvents,
      pickupEvents,
      drops,
    ] = await Promise.all([
      prisma.dropEvent.count({ where: { type: 'JOINED' } }),
      prisma.dropEvent.count({ where: { type: 'LEFT' } }),
      prisma.dropEvent.count({ where: { type: 'LOCKED' } }),
      prisma.dropEvent.count({ where: { type: 'FULFILLED' } }),
      prisma.dropEvent.count({ where: { type: 'PICKED_UP' } }),
      prisma.drop.findMany({
        select: {
          currentCount: true,
          status: true,
        },
      }),
    ]);

    // Calculate average members per drop
    const totalMembers = drops.reduce((sum, drop) => sum + drop.currentCount, 0);
    const avgMembersPerDrop = drops.length > 0 ? totalMembers / drops.length : 0;

    // Calculate success rate (locked drops / total active or locked drops)
    const completedDrops = drops.filter(d => 
      ['LOCKED', 'FULFILLED', 'READY_FOR_PICKUP'].includes(d.status)
    ).length;
    const totalRelevantDrops = drops.filter(d =>
      ['ACTIVE', 'LOCKED', 'FULFILLED', 'READY_FOR_PICKUP'].includes(d.status)
    ).length;
    const successRate = totalRelevantDrops > 0 
      ? (completedDrops / totalRelevantDrops) * 100 
      : 0;

    return NextResponse.json({
      totalJoins: joinEvents,
      totalLeaves: leaveEvents,
      totalLocks: lockEvents,
      totalFulfillments: fulfillEvents,
      totalPickups: pickupEvents,
      avgMembersPerDrop,
      successRate,
    });
  } catch (error) {
    console.error('Failed to fetch KPIs:', error);
    return NextResponse.json(
      { error: 'Failed to fetch KPIs' },
      { status: 500 }
    );
  }
}
