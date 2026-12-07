'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { TieredPricingDisplay } from '@/components/student/TieredPricingDisplay';
import { DropProgressIndicator } from '@/components/student/DropProgressIndicator';
import { CountdownTimer } from '@/components/student/CountdownTimer';
import { createDropStateMachine } from '@/lib/drop-state-machine';
import { getClock } from '@/lib/clock';

type DropWithRelations = any; // Type from server

interface DropDetailClientProps {
  initialDrop: DropWithRelations;
}

export function DropDetailClient({ initialDrop }: DropDetailClientProps) {
  const [drop, setDrop] = useState(initialDrop);
  const [isLeaving, setIsLeaving] = useState(false);
  const [userMembership, setUserMembership] = useState<string | null>(null);
  const router = useRouter();

  // Poll for status updates every 5 seconds
  useEffect(() => {
    const pollInterval = setInterval(async () => {
      try {
        const response = await fetch(`/api/drops/${drop.id}/status`);
        if (response.ok) {
          const data = await response.json();
          setDrop((prevDrop: any) => ({
            ...prevDrop,
            status: data.status,
            currentCount: data.currentCount,
            memberships: data.memberships || prevDrop.memberships,
          }));
        }
      } catch (error) {
        console.error('Failed to poll drop status:', error);
      }
    }, 5000);

    return () => clearInterval(pollInterval);
  }, [drop.id]);

  // Check if user is a member (from localStorage)
  useEffect(() => {
    const membershipId = localStorage.getItem(`membership_${drop.id}`);
    setUserMembership(membershipId);
  }, [drop.id]);

  const handleLeave = async () => {
    if (!userMembership || !confirm('Are you sure you want to leave this drop?')) {
      return;
    }

    setIsLeaving(true);
    try {
      const response = await fetch(`/api/drops/${drop.id}/leave`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ membershipId: userMembership }),
      });

      if (!response.ok) {
        const error = await response.json();
        alert(error.error || 'Failed to leave drop');
        return;
      }

      localStorage.removeItem(`membership_${drop.id}`);
      setUserMembership(null);
      router.refresh();
    } catch (error) {
      console.error('Failed to leave drop:', error);
      alert('Failed to leave drop. Please try again.');
    } finally {
      setIsLeaving(false);
    }
  };

  // Calculate current state
  const stateMachine = createDropStateMachine(drop, getClock());
  const pricing = stateMachine.getCurrentPricing();
  const canJoin = stateMachine.canJoin();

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
            <Badge variant={drop.status as any}>{drop.status}</Badge>
          </div>
        </Card>

        {/* Tiered Pricing */}
        <TieredPricingDisplay pricing={pricing} dataSource="SEEDED" />

        {/* Progress */}
        <Card>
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
          </CardContent>
        </Card>

        {/* Timing */}
        <Card>
          <CardContent>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <div className="text-sm text-gray-600 mb-1">Closes In</div>
                <CountdownTimer targetDate={drop.cutoffAt} />
              </div>
              <div>
                <div className="text-sm text-gray-600 mb-1">Pickup Time</div>
                <div className="text-sm font-medium text-gray-900">
                  {new Date(drop.pickupAt).toLocaleTimeString('en-US', {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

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
                  <h3 className="text-sm font-semibold text-gray-900 uppercase tracking-wide mb-3">
                    {category}
                  </h3>
                  <div className="space-y-3">
                    {menuByCategory[category].map((item: any) => (
                      <div
                        key={item.id}
                        className="flex items-start justify-between pb-3 border-b border-gray-100 last:border-0"
                      >
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <h4 className="font-medium text-gray-900">{item.name}</h4>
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
                        <div className="ml-4 text-right">
                          <div className="font-medium text-gray-900">₹{item.basePrice}</div>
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
                  <Badge key={member.id} variant="default">
                    {member.studentAlias}
                  </Badge>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* CTA - Join or Leave */}
        {userMembership ? (
          <div className="space-y-3">
            <div className="bg-green-50 border border-green-200 rounded-lg p-4">
              <div className="flex gap-3">
                <svg className="h-6 w-6 text-green-600 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <div>
                  <h3 className="font-semibold text-green-900">You're In!</h3>
                  <p className="text-sm text-green-800 mt-1">You've joined this drop</p>
                </div>
              </div>
            </div>
            {drop.status === 'ACTIVE' && (
              <Button 
                variant="outline" 
                size="lg" 
                fullWidth 
                onClick={handleLeave}
                disabled={isLeaving}
              >
                {isLeaving ? 'Leaving...' : 'Leave Drop'}
              </Button>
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
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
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
