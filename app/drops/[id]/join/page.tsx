'use client';

import { useState, useEffect, use } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input, TextArea } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';
import { LoadingPage } from '@/components/ui/LoadingSpinner';
import { PriceBreakdownCard } from '@/components/student/PriceBreakdownCard';
import { priceBreakdown, parsePriceTiers } from '@/lib/pricing';
import { INVITE_MESSAGES, inviteRejectionFor, isInviteRejection, type InviteRejection } from '@/lib/invite-shared';

interface MenuItem {
  id: string;
  name: string;
  basePrice: number;
  dietary: string[];
  description?: string;
  category?: string;
}

interface DropData {
  id: string;
  name: string;
  restaurant: {
    name: string;
    menuItems: MenuItem[];
  };
  currentCount: number;
  priceTiers: unknown;
  pricing: {
    currentPrice: number;
  };
  status: string;
}

export default function JoinDropPage({ params: paramsPromise }: { params: Promise<{ id: string }> }) {
  // Next 15 passes params as a Promise.
  const params = use(paramsPromise);
  const router = useRouter();
  const [drop, setDrop] = useState<DropData | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  // Set when the drop can't be joined because it expired, was cancelled or was merged
  // (from an invite link's ?invite=<reason>, or from the drop's own status).
  const [rejection, setRejection] = useState<InviteRejection | null>(null);
  
  // Cart state
  const [selectedItems, setSelectedItems] = useState<Record<string, number>>({});
  const [dietaryNote, setDietaryNote] = useState('');
  const [studentName, setStudentName] = useState('');

  useEffect(() => {
    fetchDropData();
  }, []);

  async function fetchDropData() {
    try {
      const res = await fetch(`/api/drops/${params.id}`);
      const data = await res.json();
      
      const fromLink = new URLSearchParams(window.location.search).get('invite');

      if (data.success) {
        setDrop(data.data);

        // Expired / cancelled / merged get a specific, clear message.
        const reason = inviteRejectionFor(data.data.status) ?? (isInviteRejection(fromLink) ? fromLink : null);
        if (reason) {
          setRejection(reason);
          setError(INVITE_MESSAGES[reason]);
        } else if (!data.data.canJoin.allowed) {
          setError(data.data.canJoin.reason);
        }
      } else {
        setError('Failed to load drop details');
      }
    } catch (err) {
      setError('Error loading drop');
    } finally {
      setLoading(false);
    }
  }

  function updateQuantity(itemId: string, delta: number) {
    setSelectedItems(prev => {
      const current = prev[itemId] || 0;
      const newQty = Math.max(0, current + delta);
      
      if (newQty === 0) {
        const { [itemId]: _, ...rest } = prev;
        return rest;
      }
      
      return { ...prev, [itemId]: newQty };
    });
  }

  // Transparent breakdown (lib/pricing.ts). The delivery share is the one the join API
  // will lock in: the tier price at the current group size (drop.pricing.currentPrice).
  function calculateBreakdown() {
    if (!drop) return null;

    const itemsTotal = Object.entries(selectedItems).reduce((sum, [itemId, qty]) => {
      const item = drop.restaurant.menuItems.find(i => i.id === itemId);
      return sum + (item?.basePrice || 0) * qty;
    }, 0);

    return priceBreakdown({
      itemTotal: itemsTotal,
      tiers: parsePriceTiers(drop.priceTiers),
      count: drop.currentCount,
      lockedDeliveryShare: drop.pricing.currentPrice,
    });
  }

  async function handleSubmit() {
    if (!studentName.trim()) {
      setError('Please enter your name');
      return;
    }

    if (Object.keys(selectedItems).length === 0) {
      setError('Please select at least one item');
      return;
    }

    setSubmitting(true);
    setError('');

    try {
      const res = await fetch(`/api/drops/${params.id}/join`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          studentName,
          items: selectedItems,
          dietaryNote: dietaryNote || undefined,
        }),
      });

      const data = await res.json();

      if (data.success) {
        try {
          localStorage.setItem(
            `membership_${params.id}`,
            JSON.stringify({ membershipId: data.data.membershipId, studentId: data.data.studentId })
          );
        } catch {
          // Storage can be unavailable (private mode); joining still worked.
        }
        router.push(`/drops/${params.id}/confirmation?membershipId=${data.data.membershipId}`);
      } else {
        setError(data.error || 'Failed to join drop');
      }
    } catch (err) {
      setError('Error joining drop');
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return <LoadingPage message="Loading menu..." />;
  }

  if (!drop || error) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <Card className="max-w-md">
          <CardContent>
            <div className="text-center">
              <svg className="h-12 w-12 text-red-500 mx-auto mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <h2 className="text-lg font-semibold text-gray-900 mb-2">
                {rejection === 'expired'
                  ? 'This drop has expired'
                  : rejection === 'cancelled'
                    ? 'This drop was cancelled'
                    : rejection === 'merged'
                      ? 'This drop was merged'
                      : 'Cannot Join Drop'}
              </h2>
              <p className="text-gray-600">{error}</p>
              <Button
                variant="outline"
                className="mt-4"
                onClick={() => router.push(rejection ? '/drops' : `/drops/${params.id}`)}
              >
                {rejection ? 'See active drops' : 'Go Back'}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  const selectedItemsCount = Object.values(selectedItems).reduce((a, b) => a + b, 0);
  const breakdown = calculateBreakdown();

  // Group items by category
  const menuByCategory = drop.restaurant.menuItems.reduce((acc, item) => {
    const category = item.category || 'Menu';
    if (!acc[category]) acc[category] = [];
    acc[category].push(item);
    return acc;
  }, {} as Record<string, MenuItem[]>);

  return (
    <main className="min-h-screen bg-gray-50 pb-32">
      <div className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-4xl mx-auto px-4 py-4">
          <button
            onClick={() => router.back()}
            className="flex items-center text-primary-600 hover:text-primary-700 mb-2"
          >
            <svg className="h-5 w-5 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            Back
          </button>
          <h1 className="text-2xl font-bold text-gray-900">Join {drop.name}</h1>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 py-6 space-y-6">
        {/* Student Info */}
        <Card>
          <CardHeader>
            <CardTitle>Your Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <Input
              label="Your Name"
              placeholder="Enter your name"
              value={studentName}
              onChange={(e) => setStudentName(e.target.value)}
              required
            />
            <TextArea
              label="Dietary Note (Optional)"
              placeholder="Any allergies or special requests?"
              value={dietaryNote}
              onChange={(e) => setDietaryNote(e.target.value)}
              rows={2}
            />
          </CardContent>
        </Card>

        {/* Menu Items */}
        <Card>
          <CardHeader>
            <CardTitle>Select Your Items</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {Object.entries(menuByCategory).map(([category, items]) => (
                <div key={category}>
                  <h3 className="eyebrow mt-2 mb-1">{category}</h3>
                  {items.map((item) => {
                    const qty = selectedItems[item.id] || 0;
                    return (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-3 py-3 border-b border-slate-200/60 last:border-0"
                      >
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <h4 className="font-bold text-slate-800">{item.name}</h4>
                            {item.dietary.includes('veg') && (
                              <span aria-label="Vegetarian" className="shrink-0 inline-flex items-center justify-center w-4 h-4 border-2 border-green-600">
                                <span className="w-2 h-2 rounded-full bg-green-600"></span>
                              </span>
                            )}
                            {item.dietary.includes('non-veg') && (
                              <span aria-label="Non-vegetarian" className="shrink-0 inline-flex items-center justify-center w-4 h-4 border-2 border-red-600">
                                <span className="w-2 h-2 rounded-full bg-red-600"></span>
                              </span>
                            )}
                          </div>
                          <p className="text-sm font-semibold text-slate-500">₹{item.basePrice}</p>
                        </div>
                        <div className="flex items-center gap-3 shrink-0">
                          {qty === 0 ? (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => updateQuantity(item.id, 1)}
                            >
                              Add
                            </Button>
                          ) : (
                            <div className="flex items-center gap-2">
                              <button
                                onClick={() => updateQuantity(item.id, -1)}
                                aria-label={`Remove one ${item.name}`}
                                className="w-9 h-9 rounded-xl border border-slate-300 bg-white/80 font-bold flex items-center justify-center hover:bg-slate-100"
                              >
                                −
                              </button>
                              <span className="w-6 text-center font-heading font-extrabold">{qty}</span>
                              <button
                                onClick={() => updateQuantity(item.id, 1)}
                                aria-label={`Add one ${item.name}`}
                                className="w-9 h-9 rounded-xl text-white font-bold flex items-center justify-center"
                                style={{ background: 'linear-gradient(135deg,#2563eb,#06b6d4)' }}
                              >
                                +
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Price breakdown */}
        {selectedItemsCount > 0 && breakdown && (
          <Card>
            <CardHeader>
              <CardTitle>Your price</CardTitle>
            </CardHeader>
            <CardContent>
              <PriceBreakdownCard
                breakdown={breakdown}
                caption="Your delivery share is locked when you join. Later joiners don't change what you pay."
              />
            </CardContent>
          </Card>
        )}

        {error && (
          <div role="alert" className="bg-rose-50 border border-rose-200 rounded-[20px] p-4">
            <p className="text-rose-800 font-semibold">{error}</p>
          </div>
        )}
      </div>

      {/* Fixed Bottom Bar */}
      {selectedItemsCount > 0 && (
        <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 shadow-lg z-20">
          <div className="max-w-4xl mx-auto px-4 py-4">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-sm font-semibold text-slate-500">
                  {selectedItemsCount} {selectedItemsCount === 1 ? 'item' : 'items'}
                </div>
                <div className="font-heading text-2xl font-extrabold grad-text">
                  ₹{breakdown?.finalPayable ?? 0}
                </div>
                <div className="text-xs text-gray-500">
                  Includes ₹{breakdown?.delivery.deliveryShare ?? 0} delivery share
                  {breakdown && breakdown.discount.amount > 0 ? `, −₹${breakdown.discount.amount} discount` : ''}
                </div>
                <Badge variant="SIMULATED" size="sm" className="mt-1">
                  Payment Simulated
                </Badge>
              </div>
              <Button
                variant="primary"
                size="lg"
                onClick={handleSubmit}
                loading={submitting}
                disabled={!studentName.trim()}
                className="shrink-0"
              >
                {studentName.trim() ? 'Confirm & Join' : 'Add your name first'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
