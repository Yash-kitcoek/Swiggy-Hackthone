import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    // Count events by type
    const [
      joinEvents,
      leaveEvents,
      confirmEvents,
      readyEvents,
      collectedEvents,
      drops,
    ] = await Promise.all([
      prisma.event.count({ where: { type: 'joined' } }),
      prisma.event.count({ where: { type: 'left' } }),
      prisma.event.count({ where: { type: 'confirmed' } }),
      prisma.event.count({ where: { type: 'ready' } }),
      prisma.event.count({ where: { type: 'collected' } }),
      prisma.drop.findMany({
        select: {
          currentCount: true,
          status: true,
        },
      }),
    ]);

    // Calculate average members per drop
    const totalMembers = drops.reduce((sum: number, drop) => sum + drop.currentCount, 0);
    const avgMembersPerDrop = drops.length > 0 ? totalMembers / drops.length : 0;

    // Calculate success rate (confirmed/ready/completed drops / total non-merged drops)
    const completedDrops = drops.filter((d) => 
      ['CONFIRMED', 'PREPARING', 'READY', 'COMPLETED'].includes(d.status)
    ).length;
    const totalRelevantDrops = drops.filter((d) =>
      !['MERGED'].includes(d.status)
    ).length;
    const successRate = totalRelevantDrops > 0 
      ? (completedDrops / totalRelevantDrops) * 100 
      : 0;

    // Batches counted from drop status (the stage a drop has reached), not from events.
    const totalLocks = drops.filter((d) => ['CONFIRMED', 'PREPARING', 'READY', 'COMPLETED'].includes(d.status)).length;
    const totalFulfillments = drops.filter((d) => ['READY', 'COMPLETED'].includes(d.status)).length;

    return NextResponse.json({
      totalJoins: joinEvents,
      totalLocks,
      totalFulfillments,
      totalLeaves: leaveEvents,
      totalConfirms: confirmEvents,
      totalReady: readyEvents,
      totalPickups: collectedEvents,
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
