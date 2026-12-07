import { notFound } from 'next/navigation';
import Link from 'next/link';
import { prisma } from '@/lib/db';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { TieredPricingDisplay } from '@/components/student/TieredPricingDisplay';
import { DropProgressIndicator } from '@/components/student/DropProgressIndicator';
import { createDropStateMachine } from '@/lib/drop-state-machine';
import { getClock } from '@/lib/clock';

export const dynamic = 'force-dynamic';

export default async function ConfirmationPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ membershipId?: string }>;
}) {
  const { id: dropId } = await params;
  const { membershipId } = await searchParams;

  if (!membershipId) {
    notFound();
  }

  const membership = await prisma.membership.findUnique({
    where: { id: membershipId },
    include: {
      orderItems: {
        include: {
          menuItem: true,
        },
      },
      drop: {
        include: {
          restaurant: true,
          pickupPoint: true,
          memberships: {
            select: {
              studentAlias: true,
            },
          },
        },
      },
    },
  });

  if (!membership || membership.dropId !== dropId) {
    notFound();
  }

  const drop = membership.drop;
  const stateMachine = createDropStateMachine(drop, getClock());
  const pricing = stateMachine.getCurrentPricing();

  const itemsTotal = membership.orderItems.reduce(
    (sum, item) => sum + item.priceSnapshot * item.quantity,
    0
  );
  const totalPaid = itemsTotal + membership.priceSnapshot;

  const shareUrl = typeof window !== 'undefined' 
    ? `${window.location.origin}/drops/${dropId}`
    : `https://campus-table.vercel.app/drops/${dropId}`;

  return (
    <main className="min-h-screen bg-gray-50 pb-20">
      <div className="max-w-4xl mx-auto px-4 py-8">
        {/* Success Message */}
        <div className="bg-success-50 border-2 border-success-200 rounded-lg p-6 mb-6">
          <div className="flex items-start gap-4">
            <div className="flex-shrink-0">
              <svg className="h-12 w-12 text-success-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div>
              <h1 className="text-2xl font-bold text-success-900 mb-2">
                You're In! 🎉
              </h1>
              <p className="text-success-800">
                Successfully joined <strong>{drop.name}</strong> as <strong>{membership.studentAlias}</strong>
              </p>
            </div>
          </div>
        </div>

        {/* Current Progress */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Group Progress</CardTitle>
          </CardHeader>
          <CardContent>
            <DropProgressIndicator
              currentCount={drop.currentCount}
              threshold={drop.threshold}
              capacity={drop.capacity}
              status={drop.status as any}
            />
            {drop.currentCount >= drop.threshold && (
              <div className="mt-4 bg-success-50 border border-success-200 rounded-lg p-3">
                <div className="flex items-center gap-2">
                  <svg className="h-5 w-5 text-success-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <span className="text-sm font-medium text-success-900">
                    Minimum threshold reached! Drop will be confirmed.
                  </span>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Your Order */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Your Order</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {membership.orderItems.map((item) => (
                <div key={item.id} className="flex justify-between items-center">
                  <div>
                    <div className="font-medium text-gray-900">
                      {item.quantity}x {item.menuItem.name}
                    </div>
                  </div>
                  <div className="text-gray-900">
                    ₹{item.priceSnapshot * item.quantity}
                  </div>
                </div>
              ))}
              <div className="pt-3 border-t border-gray-200 flex justify-between items-center">
                <div className="text-sm text-gray-600">
                  Group Fee (locked at current price)
                </div>
                <div className="font-medium text-gray-900">
                  ₹{membership.priceSnapshot}
                </div>
              </div>
              <div className="pt-3 border-t-2 border-gray-900 flex justify-between items-center">
                <div className="font-semibold text-gray-900">Total Paid</div>
                <div className="text-2xl font-bold text-gray-900">₹{totalPaid}</div>
              </div>
              <Badge variant="SIMULATED" size="sm">Payment Simulated</Badge>
            </div>
          </CardContent>
        </Card>

        {/* Pickup Info */}
        <Card className="mb-6">
          <CardHeader>
            <div className="flex items-center gap-2">
              <svg className="h-5 w-5 text-primary-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
              <CardTitle>Pickup Details</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            <div>
              <div className="text-sm text-gray-600">Location</div>
              <div className="font-medium text-gray-900">{drop.pickupPoint.name}</div>
              <div className="text-sm text-gray-600">{drop.pickupPoint.location}</div>
            </div>
            <div>
              <div className="text-sm text-gray-600">Pickup Time</div>
              <div className="font-medium text-gray-900">
                {new Date(drop.pickupAt).toLocaleString('en-US', {
                  weekday: 'short',
                  month: 'short',
                  day: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </div>
            </div>
            {membership.pickupCode && (
              <div className="bg-primary-50 border-2 border-primary-600 rounded-lg p-4">
                <div className="text-sm text-primary-900 font-medium mb-2">Your Pickup Code</div>
                <div className="text-3xl font-bold text-primary-700 tracking-wider">
                  {membership.pickupCode}
                </div>
                <div className="text-xs text-primary-700 mt-2">
                  Show this code when collecting your order
                </div>
              </div>
            )}
            {!membership.pickupCode && (
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <div className="text-sm text-blue-900">
                  Your pickup code will be generated once the drop is confirmed
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Share */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Invite Friends</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-gray-600 mb-4">
              More students = lower price for everyone! Share this drop:
            </p>
            <div className="flex gap-2">
              <input
                type="text"
                readOnly
                value={shareUrl}
                className="flex-1 px-3 py-2 border border-gray-300 rounded-lg bg-gray-50 text-sm"
              />
              <Button
                variant="outline"
                onClick={() => {
                  navigator.clipboard.writeText(shareUrl);
                }}
              >
                Copy Link
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Actions */}
        <div className="flex gap-4">
          <Link href="/drops" className="flex-1">
            <Button variant="outline" fullWidth>
              Browse More Drops
            </Button>
          </Link>
          <Link href={`/drops/${dropId}`} className="flex-1">
            <Button variant="primary" fullWidth>
              View Drop Progress
            </Button>
          </Link>
        </div>
      </div>
    </main>
  );
}
