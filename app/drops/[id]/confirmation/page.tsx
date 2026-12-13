import { notFound } from 'next/navigation';
import Link from 'next/link';
import { prisma } from '@/lib/db';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { TieredPricingDisplay } from '@/components/student/TieredPricingDisplay';
import { DropProgressIndicator } from '@/components/student/DropProgressIndicator';
import { CopyInviteButton } from '@/components/student/CopyInviteButton';
import { UnavailableItemsPrompt, type UnavailableOrderItem } from '@/components/student/UnavailableItemsPrompt';
import { PriceBreakdownCard } from '@/components/student/PriceBreakdownCard';
import { priceBreakdown, parsePriceTiers } from '@/lib/pricing';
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

  // Items the restaurant has since marked unavailable, not yet substituted or removed (Phase 3).
  const unavailable = membership.orderItems.filter((i) => !i.substituted && !i.menuItem.available);
  let unavailableItems: UnavailableOrderItem[] = [];
  if (unavailable.length > 0 && !['COMPLETED', 'EXPIRED', 'CANCELLED', 'MERGED'].includes(drop.status)) {
    const menu = await prisma.menuItem.findMany({
      where: { restaurantId: drop.restaurantId, available: true },
      select: { id: true, name: true, basePrice: true, imageUrl: true, category: true },
      orderBy: { basePrice: 'asc' },
    });
    unavailableItems = unavailable.map((i) => ({
      orderItemId: i.id,
      menuItem: {
        id: i.menuItem.id,
        name: i.menuItem.name,
        basePrice: i.menuItem.basePrice,
        imageUrl: i.menuItem.imageUrl,
        category: i.menuItem.category,
      },
      // Same category first, then anything else that's available.
      alternatives: [
        ...menu.filter((m) => m.category === i.menuItem.category),
        ...menu.filter((m) => m.category !== i.menuItem.category),
      ].slice(0, 6),
    }));
  }
  const stateMachine = createDropStateMachine(drop, getClock());
  const pricing = stateMachine.getCurrentPricing();

  const itemsTotal = membership.orderItems.reduce(
    (sum, item) => sum + item.priceSnapshot * item.quantity,
    0
  );
  // Same breakdown the cart showed, using the delivery share locked at join time.
  const breakdown = priceBreakdown({
    itemTotal: itemsTotal,
    tiers: parsePriceTiers(drop.priceTiers),
    count: drop.currentCount,
    lockedDeliveryShare: membership.priceSnapshot,
  });

  return (
    <main className="min-h-screen bg-gray-50 pb-20">
      <div className="max-w-3xl mx-auto px-4 py-8">
        {/* Success Message */}
        <div className="relative overflow-hidden rounded-[26px] p-6 sm:p-8 mb-6 text-white sq-rise" style={{ background: 'linear-gradient(135deg, #059669, #10b981 45%, #2dd4bf)', boxShadow: '0 24px 50px rgba(16,185,129,.3)' }}>
          <span aria-hidden="true" className="absolute -right-16 -top-16 h-56 w-56 rounded-full border-2 border-white/20" />
          <span aria-hidden="true" className="absolute -right-4 -bottom-24 h-56 w-56 rounded-full border-2 border-dashed border-white/20" />
          <div className="relative flex items-start gap-4">
            <div className="flex-shrink-0 grid place-items-center h-14 w-14 rounded-2xl bg-white/20 backdrop-blur">
              <svg className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <div>
              <h1 className="font-heading text-3xl font-extrabold tracking-tight mb-1">
                You&apos;re in!
              </h1>
              <p className="text-white/90 font-semibold">
                You joined <strong>{drop.name}</strong> as <strong>{membership.studentAlias}</strong>
              </p>
            </div>
          </div>
        </div>

        {unavailableItems.length > 0 && (
          <UnavailableItemsPrompt dropId={dropId} membershipId={membership.id} items={unavailableItems} />
        )}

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
              <div className="pt-3 border-t border-gray-200">
                <PriceBreakdownCard breakdown={breakdown} />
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
              <div className="rounded-[20px] p-5 text-center text-white" style={{ background: 'linear-gradient(135deg, #2563eb, #06b6d4)', boxShadow: '0 14px 30px rgba(37,99,235,.3)' }}>
                <div className="text-[11px] font-extrabold uppercase tracking-[.16em] text-white/85 mb-1">Your pickup code</div>
                <div className="font-heading text-4xl font-extrabold tracking-[.2em]">
                  {membership.pickupCode}
                </div>
                <div className="text-xs font-semibold text-white/85 mt-2">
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
            {['OPEN', 'THRESHOLD_REACHED'].includes(drop.status) ? (
              <CopyInviteButton inviteToken={drop.inviteToken} />
            ) : (
              <p className="text-sm text-gray-500">This drop is no longer taking new students.</p>
            )}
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
