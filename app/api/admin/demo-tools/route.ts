import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getClock } from '@/lib/clock';
import { createDropStateMachine } from '@/lib/drop-state-machine';
import { requireDemoPasscode } from '@/lib/admin-auth';
import { processExpiredDrops } from '@/lib/drop-expiry';
import { seedDemoData } from '@/lib/demo-data';
import { generateInviteToken } from '@/lib/invite';


export async function POST(request: NextRequest) {
  const denied = requireDemoPasscode(request);
  if (denied) return denied;

  try {
    const body = await request.json();
    const { action } = body;

    switch (action) {
      case 'advance-15min':
        return await advanceTime(15);
      
      case 'advance-1hour':
        return await advanceTime(60);
      
      case 'create-sample-drop':
        return await createSampleDrop();
      
      case 'lock-eligible-drops':
        return await lockEligibleDrops();
      
      case 'fulfill-locked-drops':
        return await fulfillLockedDrops();
      
      case 'reset-db':
        return await resetDatabase();
      
      case 'merge-drops':
        return await mergeCompatibleDrops();

      case 'process-expired':
        return await processExpired();
      
      default:
        return NextResponse.json(
          { error: 'Unknown action' },
          { status: 400 }
        );
    }
  } catch (error) {
    console.error('Demo tool error:', error);
    return NextResponse.json(
      { error: 'Tool execution failed' },
      { status: 500 }
    );
  }
}

async function advanceTime(minutes: number) {
  // This is a simulation - in reality, you'd update a time offset in the clock
  // For now, we'll just return success
  return NextResponse.json({
    message: `Time advanced by ${minutes} minutes (simulated)`,
  });
}

async function createSampleDrop() {
  const now = getClock().now();
  const cutoffAt = new Date(now.getTime() + 2 * 60 * 60 * 1000); // 2 hours
  const pickupAt = new Date(now.getTime() + 3 * 60 * 60 * 1000); // 3 hours

  // Get a random restaurant and pickup point
  const [restaurant, pickupPoint, campus] = await Promise.all([
    prisma.restaurant.findFirst(),
    prisma.pickupPoint.findFirst(),
    prisma.campus.findFirst(),
  ]);

  if (!restaurant || !pickupPoint || !campus) {
    return NextResponse.json(
      { error: 'Missing required data' },
      { status: 400 }
    );
  }

  const drop = await prisma.drop.create({
    data: {
      name: `Quick Drop ${new Date().toLocaleTimeString()}`,
      description: 'Sample drop created from demo tools',
      restaurantId: restaurant.id,
      pickupPointId: pickupPoint.id,
      campusId: campus.id,
      status: 'OPEN',
      inviteToken: generateInviteToken(),
      cutoffAt,
      pickupAt,
      pickupDeadline: new Date(pickupAt.getTime() + 60 * 60 * 1000), // 1 hour after pickup
      threshold: 5,
      capacity: 20,
      currentCount: 0,
      priceTiers: [
        // Per-student delivery share at each group size (same tiers as seeded drop 1).
        // Demo data, not a pricing claim.
        { minStudents: 1, pricePerPerson: 50 },
        { minStudents: 5, pricePerPerson: 45 },
        { minStudents: 8, pricePerPerson: 40 },
      ],
    },
  });

  await prisma.event.create({
    data: {
      type: 'drop_created',
      dropId: drop.id,
      metadata: { source: 'demo_tools' },
    },
  });

  return NextResponse.json({
    message: `Created drop: ${drop.name}`,
    dropId: drop.id,
  });
}

async function processExpired() {
  const result = await processExpiredDrops(prisma, getClock());
  return NextResponse.json({
    message: `Checked ${result.checked} drops past cutoff: ${result.expired} expired, ${result.confirmed} confirmed`,
    ...result,
  });
}

async function lockEligibleDrops() {
  const now = getClock().now();
  
  // Find drops that should be locked (passed cutoff and met threshold)
  const eligibleDrops = await prisma.drop.findMany({
    where: {
      status: 'OPEN',
      cutoffAt: { lte: now },
    },
  });

  let lockedCount = 0;

  for (const drop of eligibleDrops) {
    // Check if threshold is met
    if (drop.currentCount >= drop.threshold) {
      await prisma.drop.update({
        where: { id: drop.id },
        data: { status: 'CONFIRMED' },
      });

      await prisma.event.create({
        data: {
          type: 'confirmed',
          dropId: drop.id,
          metadata: { source: 'demo_tools' },
        },
      });

      lockedCount++;
    }
  }

  return NextResponse.json({
    message: `Locked ${lockedCount} drops`,
  });
}

async function fulfillLockedDrops() {
  const lockedDrops = await prisma.drop.findMany({
    where: { status: 'CONFIRMED' },
  });

  let fulfilledCount = 0;

  for (const drop of lockedDrops) {
    await prisma.drop.update({
      where: { id: drop.id },
      data: { status: 'READY' },
    });

    await prisma.event.create({
      data: {
        type: 'ready',
        dropId: drop.id,
        metadata: { source: 'demo_tools' },
      },
    });

    fulfilledCount++;
  }

  return NextResponse.json({
    message: `Fulfilled ${fulfilledCount} drops`,
  });
}

async function resetDatabase() {
  try {
    // Wipe and reseed in-process (no shell: this runs on serverless functions).
    await prisma.$transaction((tx) => seedDemoData(tx), { timeout: 60_000, maxWait: 20_000 });
    
    return NextResponse.json({
      message: 'Database reset and reseeded successfully',
    });
  } catch (error) {
    console.error('Reset DB error:', error);
    return NextResponse.json(
      { error: 'Failed to reset database' },
      { status: 500 }
    );
  }
}

async function mergeCompatibleDrops() {
  // Find compatible drops (same restaurant, same pickup time window, both OPEN)
  const activeDrops = await prisma.drop.findMany({
    where: { status: 'OPEN' },
    include: {
      memberships: {
        include: {
          orderItems: true,
        },
      },
    },
  });

  // Group by restaurant and pickup time (within 30 minutes)
  const groups: Record<string, typeof activeDrops> = {};
  
  for (const drop of activeDrops) {
    const key = `${drop.restaurantId}_${Math.floor(drop.pickupAt.getTime() / (30 * 60 * 1000))}`;
    if (!groups[key]) {
      groups[key] = [];
    }
    groups[key].push(drop);
  }

  let mergedCount = 0;

  // Merge groups with 2+ drops
  for (const group of Object.values(groups)) {
    if (group.length < 2) continue;

    // Keep the first drop, merge others into it
    const [primaryDrop, ...dropsToMerge] = group;

    for (const drop of dropsToMerge) {
      // Transfer memberships
      await prisma.membership.updateMany({
        where: { dropId: drop.id },
        data: { dropId: primaryDrop.id },
      });

      // Update primary drop count
      const newCount = primaryDrop.currentCount + drop.currentCount;
      await prisma.drop.update({
        where: { id: primaryDrop.id },
        data: { 
          currentCount: newCount,
          mergedFromIds: [...primaryDrop.mergedFromIds, drop.id],
        },
      });

      // Mark merged drop as merged
      await prisma.drop.update({
        where: { id: drop.id },
        data: { 
          status: 'MERGED',
          mergedIntoId: primaryDrop.id,
        },
      });

      await prisma.event.create({
        data: {
          type: 'merged',
          dropId: drop.id,
          metadata: {
            mergedIntoDrop: primaryDrop.id,
            source: 'demo_tools',
          },
        },
      });

      mergedCount++;
    }
  }

  return NextResponse.json({
    message: mergedCount > 0 
      ? `Merged ${mergedCount} drops` 
      : 'No compatible drops to merge',
  });
}
