import { prisma } from '@/lib/db';
import { DropCard } from '@/components/student/DropCard';
import { EmptyState } from '@/components/ui/EmptyState';

export const dynamic = 'force-dynamic';

export default async function DropsPage() {
  const drops = await prisma.drop.findMany({
    where: {
      status: {
        in: ['OPEN', 'THRESHOLD_REACHED'],
      },
    },
    include: {
      restaurant: {
        select: {
          name: true,
          cuisine: true,
          rating: true,
        },
      },
      pickupPoint: {
        select: {
          name: true,
          location: true,
        },
      },
    },
    orderBy: [
      { cutoffAt: 'asc' },
    ],
  });

  const campus = await prisma.campus.findFirst();

  return (
    <main className="min-h-screen bg-gray-50 pb-20">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-4xl mx-auto px-4 py-4">
          <h1 className="text-2xl font-bold text-primary-700">Campus Table</h1>
          {campus && (
            <p className="text-sm text-gray-600 mt-1">{campus.name}</p>
          )}
        </div>
      </div>

      {/* Content */}
      <div className="max-w-4xl mx-auto px-4 py-6">
        <div className="mb-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-1">
            Active Drops
          </h2>
          <p className="text-sm text-gray-600">
            Join a group meal and unlock lower prices
          </p>
        </div>

        {drops.length === 0 ? (
          <EmptyState
            icon={
              <svg className="h-16 w-16" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
              </svg>
            }
            title="No active drops right now"
            description="Check back soon for new group meal opportunities"
          />
        ) : (
          <div className="grid gap-4">
            {drops.map((drop) => (
              <DropCard key={drop.id} drop={drop as any} />
            ))}
          </div>
        )}

        {/* Info section */}
        <div className="mt-8 bg-blue-50 border border-blue-200 rounded-lg p-4">
          <div className="flex gap-3">
            <svg className="h-6 w-6 text-blue-600 flex-shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <div>
              <h3 className="font-semibold text-blue-900 mb-1">How it works</h3>
              <ul className="text-sm text-blue-800 space-y-1">
                <li>• Join a drop and select your food items</li>
                <li>• More students = lower price for everyone</li>
                <li>• Drop confirms when minimum reached</li>
                <li>• Collect your order with a pickup code</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
