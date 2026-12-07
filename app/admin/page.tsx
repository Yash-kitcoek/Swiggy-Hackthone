import { Suspense } from 'react';
import { AdminDashboard } from '@/components/admin/AdminDashboard';

export const dynamic = 'force-dynamic';

export default async function AdminPage() {
  // For demo purposes, we'll fetch stats via API in the client component
  // This avoids server-side Prisma initialization issues
  
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <AdminDashboard
        stats={{
          totalDrops: 0,
          activeDrops: 0,
          totalRestaurants: 0,
          totalCampuses: 0,
        }}
        recentEvents={[]}
      />
    </Suspense>
  );
}
