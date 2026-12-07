import { Suspense } from 'react';
import { prisma } from '@/lib/db';
import { RestaurantDashboard } from '@/components/restaurant/RestaurantDashboard';

export const dynamic = 'force-dynamic';

export default async function RestaurantPage() {
  // In a real app, this would be based on authenticated restaurant
  // For demo, we'll show all restaurants and let them filter
  const restaurants = await prisma.restaurant.findMany({
    select: {
      id: true,
      name: true,
      cuisine: true,
    },
    orderBy: { name: 'asc' },
  });

  return (
    <Suspense fallback={<div>Loading...</div>}>
      <RestaurantDashboard restaurants={restaurants} />
    </Suspense>
  );
}
