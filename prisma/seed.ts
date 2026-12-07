// Deterministic seed data for Campus Table demo

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  // Clear existing data
  await prisma.event.deleteMany();
  await prisma.feedback.deleteMany();
  await prisma.supportCase.deleteMany();
  await prisma.orderItem.deleteMany();
  await prisma.membership.deleteMany();
  await prisma.fulfilment.deleteMany();
  await prisma.drop.deleteMany();
  await prisma.menuItem.deleteMany();
  await prisma.restaurant.deleteMany();
  await prisma.pickupPoint.deleteMany();
  await prisma.campus.deleteMany();
  await prisma.pilotRun.deleteMany();
  await prisma.surveyResult.deleteMany();
  await prisma.gapTemplate.deleteMany();

  // Create campus
  const campus = await prisma.campus.create({
    data: {
      name: 'IIT Delhi',
      code: 'IITD',
    },
  });

  // Create pickup points
  const pickupPoints = await prisma.pickupPoint.createMany({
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

  const pickupPointsList = await prisma.pickupPoint.findMany({
    where: { campusId: campus.id },
  });

  // Create restaurants
  const dominosData = {
    name: "Domino's Pizza",
    cuisine: 'Italian, Fast Food',
    rating: 4.3,
  };

  const dominos = await prisma.restaurant.create({ data: dominosData });

  await prisma.menuItem.createMany({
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

  const mcdonalds = await prisma.restaurant.create({ data: mcdonaldsData });

  await prisma.menuItem.createMany({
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

  const kfc = await prisma.restaurant.create({ data: kfcData });

  await prisma.menuItem.createMany({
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

  // Create drops in various states
  const now = new Date();
  const oneHour = 60 * 60 * 1000;
  const oneDay = 24 * oneHour;

  // Drop 1: Active drop, nearing threshold
  const drop1 = await prisma.drop.create({
    data: {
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
  const drop2 = await prisma.drop.create({
    data: {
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
  const drop3 = await prisma.drop.create({
    data: {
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
  const drop4 = await prisma.drop.create({
    data: {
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

  // Drop 5: Confirmed and preparing
  const drop5 = await prisma.drop.create({
    data: {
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
  const drop6 = await prisma.drop.create({
    data: {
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

  // Create some memberships for active drops
  const dominosItems = await prisma.menuItem.findMany({
    where: { restaurantId: dominos.id },
  });

  for (let i = 1; i <= 6; i++) {
    const membership = await prisma.membership.create({
      data: {
        dropId: drop1.id,
        studentId: `student_${i}`,
        studentAlias: `Student ${String.fromCharCode(64 + i)}`,
        priceSnapshot: i <= 5 ? 45 : 40,
        confirmed: false,
        idempotencyKey: `idem_drop1_student${i}`,
        paymentId: `pay_drop1_student${i}`,
      },
    });

    // Add some order items
    await prisma.orderItem.create({
      data: {
        membershipId: membership.id,
        menuItemId: dominosItems[i % dominosItems.length].id,
        quantity: 1,
        priceSnapshot: dominosItems[i % dominosItems.length].basePrice,
      },
    });
  }

  // Create gap templates
  await prisma.gapTemplate.createMany({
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

  // Create events for drops
  await prisma.event.createMany({
    data: [
      { type: 'joined', dropId: drop1.id, studentId: 'student_1', timestamp: new Date(now.getTime() - 60 * 60 * 1000) },
      { type: 'joined', dropId: drop1.id, studentId: 'student_2', timestamp: new Date(now.getTime() - 55 * 60 * 1000) },
      { type: 'joined', dropId: drop1.id, studentId: 'student_3', timestamp: new Date(now.getTime() - 45 * 60 * 1000) },
      { type: 'joined', dropId: drop1.id, studentId: 'student_4', timestamp: new Date(now.getTime() - 40 * 60 * 1000) },
      { type: 'joined', dropId: drop1.id, studentId: 'student_5', timestamp: new Date(now.getTime() - 30 * 60 * 1000) },
      { type: 'joined', dropId: drop1.id, studentId: 'student_6', timestamp: new Date(now.getTime() - 20 * 60 * 1000) },
      { type: 'threshold_reached', dropId: drop2.id, timestamp: new Date(now.getTime() - 45 * 60 * 1000) },
    ],
  });

  console.log('✅ Seed completed successfully!');
  console.log(`   Campus: ${campus.name}`);
  console.log(`   Pickup Points: ${pickupPointsList.length}`);
  console.log(`   Restaurants: 3 (Domino's, McDonald's, KFC)`);
  console.log(`   Drops: 6 in various states`);
  console.log(`   Gap Templates: 3`);
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
