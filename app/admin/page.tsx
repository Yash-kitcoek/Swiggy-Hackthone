import { Suspense } from 'react';
import { prisma } from '@/lib/db';
import { AdminDashboard } from '@/components/admin/AdminDashboard';

export const dynamic = 'force-dynamic';

export default async function AdminPage() {
  // Fetch summary stats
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

  return (
    <Suspense fallback={<div>Loading...</div>}>
      <AdminDashboard
        stats={{
          totalDrops,
          activeDrops,
          totalRestaurants,
          totalCampuses,
        }}
        recentEvents={recentEvents}
      />
    </Suspense>
  );
}
