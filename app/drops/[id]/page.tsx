import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import { prisma } from '@/lib/db';
import { DropDetailClient } from '@/components/student/DropDetailClient';
import { syncDropStatus } from '@/lib/drop-expiry';
import { getClock } from '@/lib/clock';

export const dynamic = 'force-dynamic';

export default async function DropDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  
  const drop = await prisma.drop.findUnique({
    where: { id },
    include: {
      restaurant: {
        include: {
          menuItems: {
            where: { available: true },
            orderBy: { category: 'asc' },
          },
        },
      },
      pickupPoint: true,
      campus: true,
      memberships: {
        select: {
          // No membership id: it is what lets a student change their own order
          // (substitute-item), so it must never be public.
          studentAlias: true,
          confirmed: true,
          createdAt: true,
        },
        orderBy: { createdAt: 'asc' },
      },
    },
  });

  if (!drop) {
    notFound();
  }

  // Lazy expiry / auto-confirm before rendering.
  const status = await syncDropStatus(prisma, drop, getClock());

  return (
    <Suspense fallback={<div>Loading...</div>}>
      <DropDetailClient initialDrop={{ ...drop, status }} />
    </Suspense>
  );
}
