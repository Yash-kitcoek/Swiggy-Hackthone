// npm run db:seed: wipe the database and load the demo data (see lib/demo-data.ts).

import { PrismaClient } from '@prisma/client';
import { seedDemoData } from '../lib/demo-data';

const prisma = new PrismaClient();

seedDemoData(prisma)
  .then((r) => console.log(`✅ Seeded ${r.restaurants} restaurants and ${r.drops} drops`))
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
