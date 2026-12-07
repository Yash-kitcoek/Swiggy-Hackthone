// Reset demo data to clean state

import { PrismaClient } from '@prisma/client';
import { execSync } from 'child_process';

const prisma = new PrismaClient();

async function resetDemo() {
  console.log('🔄 Resetting demo data...');

  try {
    // Clear all data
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

    console.log('✅ Cleared existing data');

    // Re-seed
    console.log('🌱 Re-seeding...');
    execSync('npm run db:seed', { stdio: 'inherit' });

    console.log('✅ Demo reset complete!');
  } catch (error) {
    console.error('❌ Reset failed:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

resetDemo();
