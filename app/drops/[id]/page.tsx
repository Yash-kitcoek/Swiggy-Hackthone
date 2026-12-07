import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import { prisma } from '@/lib/db';
import { DropDetailClient } from '@/components/student/DropDetailClient';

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
          id: true,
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

  return (
    <Suspense fallback={<div>Loading...</div>}>
      <DropDetailClient initialDrop={drop} />
    </Suspense>
  );
}
