'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { TieredPricingDisplay } from '@/components/student/TieredPricingDisplay';
import { PriceBreakdownCard } from '@/components/student/PriceBreakdownCard';
import { priceBreakdown, parsePriceTiers } from '@/lib/pricing';
import { LiveGroupProgress } from '@/components/student/LiveGroupProgress';
import { CopyInviteButton } from '@/components/student/CopyInviteButton';
import { ExpiredDropMessage } from '@/components/student/ExpiredDropMessage';
import { POLL_INTERVAL_MS, shouldPoll, thresholdJustReached } from '@/lib/live-progress';
import { createDropStateMachine } from '@/lib/drop-state-machine';
import { getClock } from '@/lib/clock';
import { statusLabel, statusTone } from '@/lib/status-label';

type DropWithRelations = any; // Type from server

interface DropDetailClientProps {
  initialDrop: DropWithRelations;
}

export function DropDetailClient({ initialDrop }: DropDetailClientProps) {
  const [drop, setDrop] = useState(initialDrop);
  // Fresh server data (e.g. after router.refresh() when someone leaves) replaces local state.
  useEffect(() => {
    setDrop(initialDrop);
  }, [initialDrop]);
  const [isLeaving, setIsLeaving] = useState(false);
  const [userMembership, setUserMembership] = useState<{ membershipId: string; studentId: string } | null>(null);
  const [confirmLeave, setConfirmLeave] = useState(false);
  const [leaveError, setLeaveError] = useState<string | null>(null);
  const router = useRouter();

  const [justReached, setJustReached] = useState(false);
  const countRef = useRef<number>(initialDrop.currentCount);

  // Live progress: poll the status endpoint every 5 seconds while the drop can still change
  // and the tab is visible. Stops on a terminal status; pauses while the tab is hidden and
  // refreshes immediately when it becomes visible again.
  useEffect(() => {
    let timer: ReturnType<typeof setInterval> | null = null;
    let cancelled = false;
    let currentStatus: string = drop.status;

    const stop = () => {
      if (timer) clearInterval(timer);
      timer = null;
    };

    const poll = async () => {
      try {
        const response = await fetch(`/api/drops/${drop.id}/status`, { cache: 'no-store' });
        if (!response.ok || cancelled) return;
        const body = await response.json();
        const next = body?.data;
        if (!next || cancelled) return;

        if (thresholdJustReached(countRef.current, next.currentCount, next.threshold ?? drop.threshold)) {
          setJustReached(true);
          setTimeout(() => !cancelled && setJustReached(false), 6000);
        }
        countRef.current = next.currentCount;
        currentStatus = next.status;

        setDrop((prev: any) => ({
          ...prev,
          status: next.status,
          currentCount: next.currentCount,
          threshold: next.threshold ?? prev.threshold,
          capacity: next.capacity ?? prev.capacity,
          cutoffAt: next.cutoffAt ?? prev.cutoffAt,
        }));

        if (!shouldPoll(currentStatus, document.visibilityState)) stop();
      } catch (error) {
        console.error('Failed to poll drop status:', error);
      }
    };

    const start = () => {
      if (timer || !shouldPoll(currentStatus, document.visibilityState)) return;
      timer = setInterval(poll, POLL_INTERVAL_MS);
    };

    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        poll();
        start();
      } else {
        stop();
      }
    };

    start();
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      cancelled = true;
      stop();
      document.removeEventListener('visibilitychange', onVisibility);
    };
    // Re-run only for a different drop; status changes are tracked inside the effect.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [drop.id]);

  // Is this device a member? The join page stores { membershipId, studentId } locally.
  useEffect(() => {
    try {
      const raw = localStorage.getItem(`membership_${drop.id}`);
      if (!raw) return setUserMembership(null);
      const parsed = raw.startsWith('{') ? JSON.parse(raw) : null;
      setUserMembership(parsed?.membershipId && parsed?.studentId ? parsed : null);
    } catch {
      setUserMembership(null);
    }
  }, [drop.id]);

  const handleLeave = async () => {
    if (!userMembership) return;
    if (!confirmLeave) {
      setConfirmLeave(true);
      return;
    }

    setIsLeaving(true);
    setLeaveError(null);
    try {
      const response = await fetch(`/api/drops/${drop.id}/leave`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(userMembership),
      });

      if (!response.ok) {
        const error = await response.json().catch(() => ({}));
        setLeaveError(error.error || 'Could not leave this drop. Please try again.');
        return;
      }

      localStorage.removeItem(`membership_${drop.id}`);
      setUserMembership(null);
      setConfirmLeave(false);
      router.refresh();
    } catch (error) {
      console.error('Failed to leave drop:', error);
      setLeaveError('Could not leave this drop. Please check your connection and try again.');
    } finally {
      setIsLeaving(false);
    }
  };

  // Calculate current state
  const stateMachine = createDropStateMachine(drop, getClock());
  const pricing = stateMachine.getCurrentPricing();
  const canJoin = stateMachine.canJoin();
  const canLeave = stateMachine.canLeave();

  // Group menu items by category
  const menuByCategory = drop.restaurant.menuItems.reduce((acc: any, item: any) => {
    if (!acc[item.category]) {
      acc[item.category] = [];
    }
    acc[item.category].push(item);
    return acc;
  }, {});

  const categories = Object.keys(menuByCategory).sort();

  return (
    <main className="min-h-screen bg-gray-50 pb-20">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-4xl mx-auto px-4 py-4">
          <Link href="/drops" className="inline-flex items-center text-primary-600 hover:text-primary-700 mb-2">
            <svg className="h-5 w-5 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            Back to Drops
          </Link>
          <h1 className="text-2xl font-bold text-gray-900">{drop.name}</h1>
          {drop.description && (
            <p className="text-gray-600 mt-1">{drop.description}</p>
          )}
        </div>
      </div>

      {/* Content */}
      <div className="max-w-4xl mx-auto px-4 py-6 space-y-6">
        {/* Restaurant Info */}
        <Card>
          <div className="flex items-start justify-between">
            <div>
              <h2 className="text-lg font-semibold text-gray-900">{drop.restaurant.name}</h2>
              <p className="text-sm text-gray-600">{drop.restaurant.cuisine}</p>
              <div className="flex items-center gap-2 mt-2">
                <div className="flex items-center">
                  <svg className="h-4 w-4 text-yellow-400" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                  </svg>
                  <span className="ml-1 text-sm font-medium text-gray-700">{drop.restaurant.rating}</span>
                </div>
              </div>
            </div>
            <Badge variant={statusTone(drop.status)} className="shrink-0 whitespace-nowrap">{statusLabel(drop.status)}</Badge>
          </div>
        </Card>

        {/* Tiered Pricing */}
        <TieredPricingDisplay pricing={pricing} dataSource="SEEDED" />

        {/* Price breakdown (per student, before choosing items) */}
        <Card>
          <CardHeader>
            <CardTitle>Price breakdown</CardTitle>
          </CardHeader>
          <CardContent>
            <PriceBreakdownCard
              breakdown={priceBreakdown({
                itemTotal: null,
                tiers: parsePriceTiers(drop.priceTiers),
                count: drop.currentCount,
                lockedDeliveryShare: pricing.currentPrice,
              })}
              caption="If you join now. Your delivery share is locked when you join."
            />
          </CardContent>
        </Card>

        {/* Live group progress */}
        <Card>
          <CardHeader>
            <CardTitle>Group Progress</CardTitle>
          </CardHeader>
          <CardContent>
            <LiveGroupProgress
              currentCount={drop.currentCount}
              threshold={drop.threshold}
              capacity={drop.capacity}
              cutoffAt={drop.cutoffAt}
              status={drop.status}
              justReached={justReached}
              paused={!shouldPoll(drop.status, 'visible')}
            />
          </CardContent>
        </Card>

        {/* Timing */}
        <Card>
          <CardContent>
            <div className="text-sm text-gray-600 mb-1">Pickup Time</div>
            <div className="text-sm font-medium text-gray-900">
              {new Date(drop.pickupAt).toLocaleTimeString('en-US', {
                hour: '2-digit',
                minute: '2-digit',
              })}
            </div>
          </CardContent>
        </Card>

        {/* Invite */}
        {drop.inviteToken && (drop.status === 'OPEN' || drop.status === 'THRESHOLD_REACHED') && (
          <Card>
            <CardHeader>
              <CardTitle>Invite friends</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-gray-600 mb-3">
                Every student who joins brings the price down for everyone.
              </p>
              <CopyInviteButton inviteToken={drop.inviteToken} />
            </CardContent>
          </Card>
        )}

        {/* Pickup Point */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <svg className="h-5 w-5 text-primary-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
              <CardTitle>Pickup Location</CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-gray-900 font-medium">{drop.pickupPoint.name}</div>
            <div className="text-sm text-gray-600 mt-1">{drop.pickupPoint.location}</div>
          </CardContent>
        </Card>

        {/* Menu */}
        <Card>
          <CardHeader>
            <CardTitle>Menu</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-6">
              {categories.map((category) => (
                <div key={category}>
                  <h3 className="eyebrow mb-3">
                    {category}
                  </h3>
                  <div className="space-y-3">
                    {menuByCategory[category].map((item: any) => (
                      <div
                        key={item.id}
                        className="flex items-start justify-between gap-3 pb-3 border-b border-slate-200/60 last:border-0"
                      >
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <h4 className="font-bold text-slate-800">{item.name}</h4>
                            {item.dietary.includes('veg') && (
                              <span className="inline-flex items-center justify-center w-4 h-4 border-2 border-green-600">
                                <span className="w-2 h-2 rounded-full bg-green-600"></span>
                              </span>
                            )}
                            {item.dietary.includes('non-veg') && (
                              <span className="inline-flex items-center justify-center w-4 h-4 border-2 border-red-600">
                                <span className="w-2 h-2 rounded-full bg-red-600"></span>
                              </span>
                            )}
                          </div>
                          {item.description && (
                            <p className="text-sm text-gray-600 mt-1">{item.description}</p>
                          )}
                        </div>
                        <div className="shrink-0 text-right">
                          <div className="font-heading font-extrabold text-slate-800">₹{item.basePrice}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Participants */}
        {drop.memberships.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle>Participants ({drop.memberships.length})</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                {drop.memberships.map((member: any) => (
                  <Badge key={member.studentAlias} variant="default">
                    {member.studentAlias}
                  </Badge>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* CTA - Join or Leave */}
        {drop.status === 'EXPIRED' ? (
          <ExpiredDropMessage
            dropName={drop.name}
            threshold={drop.threshold}
            actualCount={drop.currentCount}
            restaurantId={drop.restaurant.id}
            restaurantName={drop.restaurant.name}
          />
        ) : userMembership ? (
          <div className="space-y-3">
            <div className="rounded-[22px] p-5 text-white flex items-start gap-3" style={{ background: 'linear-gradient(135deg, #059669, #10b981 50%, #2dd4bf)', boxShadow: '0 16px 36px rgba(16,185,129,.28)' }}>
              <svg className="h-7 w-7 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
              </svg>
              <div className="min-w-0">
                <h3 className="font-heading text-lg font-extrabold">You&apos;re in this drop</h3>
                <p className="text-sm font-semibold text-white/90 mt-0.5">Your order, price and pickup code are on your order page.</p>
              </div>
            </div>
            <Link href={`/drops/${drop.id}/confirmation?membershipId=${userMembership.membershipId}`} className="block">
              <Button variant="primary" size="lg" fullWidth>View my order</Button>
            </Link>
            {canLeave.allowed && (
              <Button variant={confirmLeave ? 'accent' : 'outline'} size="lg" fullWidth onClick={handleLeave} loading={isLeaving}>
                {confirmLeave ? 'Tap again to confirm leaving' : 'Leave this drop'}
              </Button>
            )}
            {confirmLeave && !isLeaving && (
              <button type="button" onClick={() => setConfirmLeave(false)} className="w-full text-sm font-bold text-slate-500 hover:text-slate-800 py-1">
                Keep my spot
              </button>
            )}
            {leaveError && (
              <p role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 p-3 text-sm font-semibold text-rose-800">{leaveError}</p>
            )}
          </div>
        ) : canJoin.allowed ? (
          <div className="sticky bottom-4">
            <Link href={`/drops/${drop.id}/join`}>
              <Button variant="primary" size="lg" fullWidth>
                Join This Drop
              </Button>
            </Link>
          </div>
        ) : (
          <div className="bg-amber-50/90 border border-amber-200 rounded-[20px] p-4">
            <div className="flex gap-3">
              <svg className="h-6 w-6 text-yellow-600 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
              <div>
                <h3 className="font-semibold text-yellow-900">Cannot Join</h3>
                <p className="text-sm text-yellow-800 mt-1">{canJoin.reason}</p>
              </div>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
