import { randomBytes } from 'crypto';
// Demo data for Swiggy Squad (simulated campus, restaurants and drops).
//
// Used three ways:
//  - prisma/seed.ts (npm run db:seed): wipe and seed everything.
//  - ensureDemoData(): called by the app on read. Seeds an empty database, and when no
//    drop is open to join any more (every drop time is relative to "now", so a demo goes
//    stale within hours) adds a fresh batch of drops. Existing data is never wiped here.
//  - Demo Tools "Reset demo data": wipe and reseed, from the admin drawer (works on serverless).

import type { Prisma, PrismaClient } from '@prisma/client';
import { generateInviteToken } from './invite';

type Db = Prisma.TransactionClient | PrismaClient;

const LOCK_KEY = 732_210_451; // any constant: serialises concurrent seeders across instances

export async function wipeDemoData(db: Db) {
  await db.event.deleteMany();
  await db.feedback.deleteMany();
  await db.supportCase.deleteMany();
  await db.orderItem.deleteMany();
  await db.membership.deleteMany();
  await db.fulfilment.deleteMany();
  await db.drop.deleteMany();
  await db.menuItem.deleteMany();
  await db.restaurant.deleteMany();
  await db.pickupPoint.deleteMany();
  await db.campus.deleteMany();
  await db.pilotRun.deleteMany();
  await db.surveyResult.deleteMany();
  await db.gapTemplate.deleteMany();
}

/** Campus, pickup points, restaurants and menus. */
async function seedBase(db: Db) {
  // Create campus
  const campus = await db.campus.create({
    data: {
      name: 'IIT Delhi',
      code: 'IITD',
    },
  });

  // Create pickup points
  const pickupPoints = await db.pickupPoint.createMany({
    data: [
      {
        campusId: campus.id,
        name: 'Kumaon Hostel Gate',
        location: 'Near basketball court',
        approved: true,
        capacity: 50,
      },
      {
        campusId: campus.id,
        name: 'Nilgiri Hostel Entrance',
        location: 'Main entrance',
        approved: true,
        capacity: 40,
      },
      {
        campusId: campus.id,
        name: 'Shivalik Hostel Common Room',
        location: 'Ground floor',
        approved: true,
        capacity: 60,
      },
      {
        campusId: campus.id,
        name: 'CSE Department Canteen',
        location: 'Block 4, 2nd floor',
        approved: true,
        capacity: 30,
      },
    ],
  });

  const pickupPointsList = await db.pickupPoint.findMany({
    where: { campusId: campus.id },
  });

  // Create restaurants
  const dominosData = {
    name: "Domino's Pizza",
    cuisine: 'Italian, Fast Food',
    rating: 4.3,
  };

  const dominos = await db.restaurant.create({ data: dominosData });

  await db.menuItem.createMany({
    data: [
      {
        restaurantId: dominos.id,
        name: 'Margherita Pizza (Medium)',
        category: 'Pizza',
        basePrice: 299,
        dietary: ['veg'],
        available: true,
      },
      {
        restaurantId: dominos.id,
        name: 'Farmhouse Pizza (Medium)',
        category: 'Pizza',
        basePrice: 399,
        dietary: ['veg'],
        available: true,
      },
      {
        restaurantId: dominos.id,
        name: 'Peppy Paneer Pizza (Medium)',
        category: 'Pizza',
        basePrice: 449,
        dietary: ['veg'],
        available: true,
      },
      {
        restaurantId: dominos.id,
        name: 'Chicken Dominator (Medium)',
        category: 'Pizza',
        basePrice: 549,
        dietary: ['non-veg'],
        available: true,
      },
      {
        restaurantId: dominos.id,
        name: 'Garlic Breadsticks',
        category: 'Sides',
        basePrice: 99,
        dietary: ['veg'],
        available: true,
      },
      {
        restaurantId: dominos.id,
        name: 'Choco Lava Cake',
        category: 'Dessert',
        basePrice: 99,
        dietary: ['veg'],
        available: true,
      },
    ],
  });

  const mcdonaldsData = {
    name: "McDonald's",
    cuisine: 'Burgers, Fast Food',
    rating: 4.1,
  };

  const mcdonalds = await db.restaurant.create({ data: mcdonaldsData });

  await db.menuItem.createMany({
    data: [
      {
        restaurantId: mcdonalds.id,
        name: 'McAloo Tikki Burger',
        category: 'Burgers',
        basePrice: 55,
        dietary: ['veg'],
        available: true,
      },
      {
        restaurantId: mcdonalds.id,
        name: 'McSpicy Paneer Burger',
        category: 'Burgers',
        basePrice: 169,
        dietary: ['veg'],
        available: true,
      },
      {
        restaurantId: mcdonalds.id,
        name: 'McChicken Burger',
        category: 'Burgers',
        basePrice: 129,
        dietary: ['non-veg'],
        available: true,
      },
      {
        restaurantId: mcdonalds.id,
        name: 'Medium Fries',
        category: 'Sides',
        basePrice: 99,
        dietary: ['veg'],
        available: true,
      },
      {
        restaurantId: mcdonalds.id,
        name: 'Soft Serve (Vanilla)',
        category: 'Dessert',
        basePrice: 25,
        dietary: ['veg'],
        available: true,
      },
    ],
  });

  const kfcData = {
    name: 'KFC',
    cuisine: 'Chicken, Fast Food',
    rating: 4.2,
  };

  const kfc = await db.restaurant.create({ data: kfcData });

  await db.menuItem.createMany({
    data: [
      {
        restaurantId: kfc.id,
        name: 'Veg Zinger Burger',
        category: 'Burgers',
        basePrice: 189,
        dietary: ['veg'],
        available: true,
      },
      {
        restaurantId: kfc.id,
        name: 'Classic Zinger Burger',
        category: 'Burgers',
        basePrice: 199,
        dietary: ['non-veg'],
        available: true,
      },
      {
        restaurantId: kfc.id,
        name: '6 Pc Hot Wings',
        category: 'Chicken',
        basePrice: 229,
        dietary: ['non-veg'],
        available: true,
      },
      {
        restaurantId: kfc.id,
        name: 'Popcorn Chicken (Regular)',
        category: 'Chicken',
        basePrice: 179,
        dietary: ['non-veg'],
        available: true,
      },
      {
        restaurantId: kfc.id,
        name: 'Chicken Bucket (8 Pc)',
        category: 'Chicken',
        basePrice: 699,
        dietary: ['non-veg'],
        available: true,
      },
      {
        restaurantId: kfc.id,
        name: 'Chocolate Mousse Cake',
        category: 'Dessert',
        basePrice: 109,
        dietary: ['veg'],
        available: true,
      },
    ],
  });

  return { campus, pickupPointsList, dominos, mcdonalds, kfc };
}

type Base = Awaited<ReturnType<typeof seedBase>>;

async function loadBase(db: Db): Promise<Base | null> {
  const campus = await db.campus.findFirst({ orderBy: { createdAt: 'asc' } });
  if (!campus) return null;
  const pickupPointsList = await db.pickupPoint.findMany({ where: { campusId: campus.id }, orderBy: { name: 'asc' } });
  const restaurants = await db.restaurant.findMany();
  const byName = (n: string) => restaurants.find((r) => r.name.toLowerCase().includes(n));
  const dominos = byName('domino'); const mcdonalds = byName('mcdonald'); const kfc = byName('kfc');
  if (!dominos || !mcdonalds || !kfc || pickupPointsList.length < 3) return null;
  return { campus, pickupPointsList, dominos, mcdonalds, kfc };
}

/** Six drops in different states, timed relative to now, plus their members and events. */
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
/** Same 6-character format as codes issued on join. */
function demoPickupCode(): string {
  const bytes = randomBytes(6);
  let code = '';
  for (let i = 0; i < 6; i++) code += CODE_CHARS[bytes[i] % CODE_CHARS.length];
  return code;
}

async function seedDrops(db: Db, base: Base) {
  const { campus, pickupPointsList, dominos, mcdonalds, kfc } = base;
  const batch = Date.now().toString(36);
  // Create drops in various states
  const now = new Date();
  const oneHour = 60 * 60 * 1000;
  const oneDay = 24 * oneHour;

  // Drop 1: Active drop, nearing threshold
  const drop1 = await db.drop.create({
    data: {
      inviteToken: generateInviteToken(),
      campusId: campus.id,
      restaurantId: dominos.id,
      pickupPointId: pickupPointsList[0].id,
      name: 'Sunday Night Pizza Party',
      description: 'Beat the mess-off blues!',
      threshold: 8,
      capacity: 15,
      priceTiers: [
        { minStudents: 1, pricePerPerson: 50 },
        { minStudents: 5, pricePerPerson: 45 },
        { minStudents: 8, pricePerPerson: 40 },
        { minStudents: 12, pricePerPerson: 35 },
      ],
      cutoffAt: new Date(now.getTime() + 2 * oneHour),
      pickupAt: new Date(now.getTime() + 3 * oneHour),
      pickupDeadline: new Date(now.getTime() + 4 * oneHour),
      status: 'OPEN',
      currentCount: 6,
    },
  });

  // Drop 2: Threshold reached, waiting for cutoff
  const drop2 = await db.drop.create({
    data: {
      inviteToken: generateInviteToken(),
      campusId: campus.id,
      restaurantId: mcdonalds.id,
      pickupPointId: pickupPointsList[1].id,
      name: 'Quick Lunch Run',
      description: 'Between classes? Join us!',
      threshold: 10,
      capacity: 20,
      priceTiers: [
        { minStudents: 1, pricePerPerson: 30 },
        { minStudents: 7, pricePerPerson: 25 },
        { minStudents: 10, pricePerPerson: 20 },
        { minStudents: 15, pricePerPerson: 18 },
      ],
      cutoffAt: new Date(now.getTime() + 1.5 * oneHour),
      pickupAt: new Date(now.getTime() + 2.5 * oneHour),
      pickupDeadline: new Date(now.getTime() + 3.5 * oneHour),
      status: 'THRESHOLD_REACHED',
      currentCount: 12,
    },
  });

  // Drop 3: Near failure (merge candidate)
  const drop3 = await db.drop.create({
    data: {
      inviteToken: generateInviteToken(),
      campusId: campus.id,
      restaurantId: kfc.id,
      pickupPointId: pickupPointsList[2].id,
      name: 'Late Night Chicken Cravings',
      description: 'Study fuel for night owls',
      threshold: 10,
      capacity: 15,
      priceTiers: [
        { minStudents: 1, pricePerPerson: 40 },
        { minStudents: 6, pricePerPerson: 35 },
        { minStudents: 10, pricePerPerson: 30 },
      ],
      cutoffAt: new Date(now.getTime() + 20 * 60 * 1000), // 20 min away
      pickupAt: new Date(now.getTime() + 1.5 * oneHour),
      pickupDeadline: new Date(now.getTime() + 2.5 * oneHour),
      status: 'OPEN',
      currentCount: 7, // 70% of threshold, merge candidate
    },
  });

  // Drop 4: Another merge candidate (same restaurant and time)
  const drop4 = await db.drop.create({
    data: {
      inviteToken: generateInviteToken(),
      campusId: campus.id,
      restaurantId: kfc.id,
      pickupPointId: pickupPointsList[2].id,
      name: 'KFC Study Break',
      description: 'Exam prep comfort food',
      threshold: 8,
      capacity: 12,
      priceTiers: [
        { minStudents: 1, pricePerPerson: 40 },
        { minStudents: 6, pricePerPerson: 35 },
        { minStudents: 10, pricePerPerson: 30 },
      ],
      cutoffAt: new Date(now.getTime() + 25 * 60 * 1000), // 25 min away
      pickupAt: new Date(now.getTime() + 1.5 * oneHour),
      pickupDeadline: new Date(now.getTime() + 2.5 * oneHour),
      status: 'OPEN',
      currentCount: 6, // 75% of threshold, merge candidate
    },
  });

  // Create some memberships for active drops
  const dominosItems = await db.menuItem.findMany({
    where: { restaurantId: dominos.id },
  });

  for (let i = 1; i <= 6; i++) {
    const membership = await db.membership.create({
      data: {
        dropId: drop1.id,
        studentId: `demo_${batch}_${i}`,
        studentAlias: `Student ${String.fromCharCode(64 + i)}`,
        priceSnapshot: i <= 5 ? 45 : 40,
        confirmed: false,
        idempotencyKey: `idem_${batch}_s${i}`,
        paymentId: `pay_${batch}_s${i}`,
      },
    });

    // Add some order items
    await db.orderItem.create({
      data: {
        membershipId: membership.id,
        menuItemId: dominosItems[i % dominosItems.length].id,
        quantity: 1,
        priceSnapshot: dominosItems[i % dominosItems.length].basePrice,
      },
    });
  }

  // Create events for drops
  await db.event.createMany({
    data: [
      { type: 'joined', dropId: drop1.id, studentId: `demo_${batch}_1`, timestamp: new Date(now.getTime() - 60 * 60 * 1000) },
      { type: 'joined', dropId: drop1.id, studentId: `demo_${batch}_2`, timestamp: new Date(now.getTime() - 55 * 60 * 1000) },
      { type: 'joined', dropId: drop1.id, studentId: `demo_${batch}_3`, timestamp: new Date(now.getTime() - 45 * 60 * 1000) },
      { type: 'joined', dropId: drop1.id, studentId: `demo_${batch}_4`, timestamp: new Date(now.getTime() - 40 * 60 * 1000) },
      { type: 'joined', dropId: drop1.id, studentId: `demo_${batch}_5`, timestamp: new Date(now.getTime() - 30 * 60 * 1000) },
      { type: 'joined', dropId: drop1.id, studentId: `demo_${batch}_6`, timestamp: new Date(now.getTime() - 20 * 60 * 1000) },
      { type: 'threshold_reached', dropId: drop2.id, timestamp: new Date(now.getTime() - 45 * 60 * 1000) },
    ],
  });

  await seedKitchenDrops(db, base);
}

/** Drops already in the kitchen (preparing / ready) with members holding pickup codes. */
async function seedKitchenDrops(db: Db, { campus, pickupPointsList, dominos, mcdonalds }: Base) {
  const batch = Date.now().toString(36);
  // Create drops in various states
  const now = new Date();
  const oneHour = 60 * 60 * 1000;
  const dominosItems = await db.menuItem.findMany({ where: { restaurantId: dominos.id } });
  // Drop 5: Confirmed and preparing
  const drop5 = await db.drop.create({
    data: {
      inviteToken: generateInviteToken(),
      campusId: campus.id,
      restaurantId: dominos.id,
      pickupPointId: pickupPointsList[0].id,
      name: 'Afternoon Snack Drop',
      threshold: 5,
      capacity: 10,
      priceTiers: [
        { minStudents: 1, pricePerPerson: 50 },
        { minStudents: 5, pricePerPerson: 40 },
      ],
      cutoffAt: new Date(now.getTime() - 30 * 60 * 1000), // 30 min ago
      pickupAt: new Date(now.getTime() + 30 * 60 * 1000), // 30 min from now
      pickupDeadline: new Date(now.getTime() + 1.5 * oneHour),
      status: 'PREPARING',
      currentCount: 7,
    },
  });

  // Drop 6: Ready for pickup
  const drop6 = await db.drop.create({
    data: {
      inviteToken: generateInviteToken(),
      campusId: campus.id,
      restaurantId: mcdonalds.id,
      pickupPointId: pickupPointsList[1].id,
      name: 'Breakfast Club',
      threshold: 6,
      capacity: 12,
      priceTiers: [
        { minStudents: 1, pricePerPerson: 35 },
        { minStudents: 6, pricePerPerson: 28 },
      ],
      cutoffAt: new Date(now.getTime() - 1.5 * oneHour),
      pickupAt: new Date(now.getTime() - 15 * 60 * 1000), // 15 min ago
      pickupDeadline: new Date(now.getTime() + 45 * 60 * 1000),
      status: 'READY',
      currentCount: 8,
    },
  });

  // Confirmed batches the restaurant board can work with: real members, items and
  // pickup codes (the drop counts above match the number of members created here).
  const mcdonaldsItems = await db.menuItem.findMany({ where: { restaurantId: mcdonalds.id } });
  const batches: Array<{ drop: { id: string }; items: typeof dominosItems; members: number; share: number; collected: number }> = [
    { drop: drop5, items: dominosItems, members: 7, share: 40, collected: 0 },
    { drop: drop6, items: mcdonaldsItems, members: 8, share: 28, collected: 3 },
  ];
  for (const [b, { drop, items, members, share, collected }] of batches.entries()) {
    for (let i = 1; i <= members; i++) {
      const item = items[(i + b) % items.length];
      await db.membership.create({
        data: {
          dropId: drop.id,
          studentId: `demo_${batch}_b${b}_${i}`,
          studentAlias: `Student ${String.fromCharCode(64 + i)}`,
          priceSnapshot: share,
          confirmed: true,
          collected: i <= collected,
          pickupCode: demoPickupCode(),
          idempotencyKey: `idem_${batch}_b${b}_${i}`,
          paymentId: `pay_${batch}_b${b}_${i}`,
          orderItems: {
            create: [{ menuItemId: item.id, quantity: 1 + (i % 2), priceSnapshot: item.basePrice }],
          },
        },
      });
    }
  }

}


/** Wipe and seed everything (npm run db:seed, and Demo Tools "Reset demo data"). */
export async function seedDemoData(db: Db) {
  await wipeDemoData(db);
  const base = await seedBase(db);
  await seedDrops(db, base);
  // Create gap templates
  await db.gapTemplate.createMany({
    data: [
      {
        name: 'Sunday Night Mess-Off',
        description: 'Students skip hostel dinner on Sundays',
        schedule: 'Sunday 20:00-21:00',
        threshold: 10,
        capacity: 25,
        priceTiers: [
          { minStudents: 1, pricePerPerson: 50 },
          { minStudents: 8, pricePerPerson: 40 },
          { minStudents: 15, pricePerPerson: 35 },
        ],
      },
      {
        name: 'Exam Week Late Night',
        description: 'Students study late during exams',
        schedule: 'Mon-Fri 23:00-00:00 (exam weeks)',
        threshold: 8,
        capacity: 20,
        priceTiers: [
          { minStudents: 1, pricePerPerson: 45 },
          { minStudents: 6, pricePerPerson: 38 },
          { minStudents: 12, pricePerPerson: 32 },
        ],
      },
      {
        name: 'Post-Lab Snack',
        description: 'After long lab sessions',
        schedule: 'Tue/Thu 17:00-18:00',
        threshold: 6,
        capacity: 15,
        priceTiers: [
          { minStudents: 1, pricePerPerson: 40 },
          { minStudents: 5, pricePerPerson: 32 },
        ],
      },
    ],
  });

  return { restaurants: 3, drops: 6 };
}

let lastCheck = 0;

/**
 * Make sure there is something to demo: seed an empty database, or add a fresh batch of
 * drops when none is open to join. Cheap: runs at most once a minute per server instance,
 * and a Postgres advisory lock stops two instances seeding at the same time.
 */
export async function ensureDemoData(prisma: PrismaClient): Promise<'seeded' | 'refreshed' | 'ok'> {
  if (Date.now() - lastCheck < 60_000) return 'ok';
  lastCheck = Date.now();
  return prisma.$transaction(
    async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(${LOCK_KEY})`;
      const base = await loadBase(tx);
      if (!base) {
        await seedDemoData(tx);
        return 'seeded' as const;
      }
      const joinable = await tx.drop.count({
        where: { status: { in: ['OPEN', 'THRESHOLD_REACHED'] }, cutoffAt: { gt: new Date() } },
      });
      // The restaurant board needs a batch in the kitchen with members holding pickup codes.
      const inKitchen = await tx.membership.count({
        where: {
          pickupCode: { not: null },
          collected: false,
          drop: { status: { in: ['CONFIRMED', 'PREPARING', 'READY'] }, pickupDeadline: { gt: new Date() } },
        },
      });
      if (joinable === 0) {
        await seedDrops(tx, base); // includes a kitchen batch
        return 'refreshed' as const;
      }
      if (inKitchen === 0) {
        await seedKitchenDrops(tx, base);
        return 'refreshed' as const;
      }
      return 'ok' as const;
    },
    { timeout: 60_000, maxWait: 20_000 }
  );
}
