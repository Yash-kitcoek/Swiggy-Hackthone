'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { statusLabel, statusTone } from '@/lib/status-label';

interface Restaurant {
  id: string;
  name: string;
  cuisine: string;
}

interface RestaurantDashboardProps {
  restaurants: Restaurant[];
}

interface Drop {
  id: string;
  name: string;
  status: string;
  currentCount: number;
  threshold: number;
  capacity: number;
  pickupAt: string;
  pickupPoint: {
    name: string;
    location: string;
  };
  memberships: Array<{
    id: string;
    studentAlias: string;
    orderItems: Array<{
      menuItemId: string;
      quantity: number;
      menuItem: {
        name: string;
        category: string;
      };
    }>;
    pickupCode?: string;
    collected?: boolean;
  }>;
}

const NEXT_STEP: Record<string, { to: 'PREPARING' | 'READY'; label: string } | undefined> = {
  CONFIRMED: { to: 'PREPARING', label: 'Start preparing' },
  PREPARING: { to: 'READY', label: 'Mark ready' },
};

export function RestaurantDashboard({ restaurants }: RestaurantDashboardProps) {
  const [selectedRestaurant, setSelectedRestaurant] = useState<string>(
    restaurants[0]?.id || ''
  );
  const [drops, setDrops] = useState<Drop[]>([]);
  const [loading, setLoading] = useState(true);
  const [pickupCode, setPickupCode] = useState('');
  const [validatingCode, setValidatingCode] = useState(false);
  const [validationMessage, setValidationMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  // Fetch drops for selected restaurant
  useEffect(() => {
    if (!selectedRestaurant) return;

    const fetchDrops = async () => {
      setLoading(true);
      try {
        const response = await fetch(
          `/api/restaurant/drops?restaurantId=${selectedRestaurant}`
        );
        if (response.ok) {
          const data = await response.json();
          setDrops(data.drops);
        }
      } catch (error) {
        console.error('Failed to fetch drops:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchDrops();
    
    // Poll every 10 seconds
    const interval = setInterval(fetchDrops, 10000);
    return () => clearInterval(interval);
  }, [selectedRestaurant]);

  const handleValidatePickupCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pickupCode.trim()) return;

    setValidatingCode(true);
    setValidationMessage(null);

    try {
      const response = await fetch('/api/restaurant/validate-pickup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          pickupCode: pickupCode.toUpperCase(),
          restaurantId: selectedRestaurant,
        }),
      });

      const data = await response.json();

      if (response.ok) {
        setValidationMessage({
          type: 'success',
          text: data.batchCompleted
            ? `✓ Order handed to ${data.studentAlias}. Every order in this batch is collected.`
            : `✓ Order verified for ${data.studentAlias}`,
        });
        setPickupCode('');
        
        // Refresh drops to show updated pickup status
        const refreshResponse = await fetch(
          `/api/restaurant/drops?restaurantId=${selectedRestaurant}`
        );
        if (refreshResponse.ok) {
          const refreshData = await refreshResponse.json();
          setDrops(refreshData.drops);
        }
      } else {
        setValidationMessage({
          type: 'error',
          text: data.error || 'Invalid pickup code',
        });
      }
    } catch (error) {
      setValidationMessage({
        type: 'error',
        text: 'Failed to validate code',
      });
    } finally {
      setValidatingCode(false);
      // The message stays until the next code is typed: auto-hiding it shifted the
      // whole board up mid-click.
    }
  };

  const [advancing, setAdvancing] = useState<string | null>(null);
  const [batchError, setBatchError] = useState<{ id: string; text: string } | null>(null);

  const refreshDrops = async () => {
    const res = await fetch(`/api/restaurant/drops?restaurantId=${selectedRestaurant}`);
    if (res.ok) setDrops((await res.json()).drops);
  };

  // Kitchen moves a batch forward: Confirmed → Preparing → Ready for pickup.
  const advanceBatch = async (dropId: string, to: 'PREPARING' | 'READY') => {
    setAdvancing(dropId);
    setBatchError(null);
    try {
      const res = await fetch(`/api/restaurant/drops/${dropId}/status`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ restaurantId: selectedRestaurant, to }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) setBatchError({ id: dropId, text: data.error || 'Could not update this batch' });
      await refreshDrops();
    } catch {
      setBatchError({ id: dropId, text: 'Could not update this batch. Check your connection.' });
    } finally {
      setAdvancing(null);
    }
  };

  // Aggregate orders by menu item
  const aggregateOrders = (drop: Drop) => {
    const aggregated: Record<string, { 
      name: string; 
      category: string; 
      quantity: number 
    }> = {};

    drop.memberships.forEach((member) => {
      member.orderItems.forEach((item) => {
        const key = item.menuItemId;
        if (!aggregated[key]) {
          aggregated[key] = {
            name: item.menuItem.name,
            category: item.menuItem.category,
            quantity: 0,
          };
        }
        aggregated[key].quantity += item.quantity;
      });
    });

    return Object.values(aggregated).sort((a, b) => a.category.localeCompare(b.category));
  };

  const selectedRestaurantName = restaurants.find(r => r.id === selectedRestaurant)?.name || '';

  return (
    <main className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4">
        {/* Header */}
        <div className="mb-8">
          <span className="eyebrow">Kitchen</span>
            <h1 className="font-heading text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-800 mt-1">Restaurant <span className="grad-text">board</span></h1>
          <p className="text-gray-600 mt-2">Manage orders and fulfillment</p>
        </div>

        {/* Restaurant Selector */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Select Restaurant</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {restaurants.map((restaurant) => (
                <Button
                  key={restaurant.id}
                  variant={selectedRestaurant === restaurant.id ? 'primary' : 'outline'}
                  onClick={() => setSelectedRestaurant(restaurant.id)}
                >
                  {restaurant.name}
                </Button>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Pickup Code Validator */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Validate Pickup Code</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleValidatePickupCode} className="flex flex-col sm:flex-row gap-3">
              <Input
                type="text"
                placeholder="Enter 6-digit code (e.g., ABC123)"
                value={pickupCode}
                onChange={(e) => {
                  setPickupCode(e.target.value.toUpperCase());
                  if (validationMessage) setValidationMessage(null);
                }}
                maxLength={6}
                className="flex-1"
              />
              <Button
                type="submit"
                variant="primary"
                disabled={validatingCode || pickupCode.length !== 6}
              >
                {validatingCode ? 'Validating...' : 'Validate'}
              </Button>
            </form>
            {validationMessage && (
              <div
                className={`mt-3 p-3 rounded-lg ${
                  validationMessage.type === 'success'
                    ? 'bg-green-50 text-green-800 border border-green-200'
                    : 'bg-red-50 text-red-800 border border-red-200'
                }`}
              >
                {validationMessage.text}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Active Drops */}
        <div className="space-y-6">
          <h2 className="text-xl font-semibold text-gray-900">
            Active Drops for {selectedRestaurantName}
          </h2>

          {loading ? (
            <Card>
              <CardContent>
                <div className="text-center py-8 text-gray-600">Loading drops...</div>
              </CardContent>
            </Card>
          ) : drops.length === 0 ? (
            <Card>
              <CardContent>
                <div className="text-center py-8 text-gray-600">
                  No active drops for this restaurant
                </div>
              </CardContent>
            </Card>
          ) : (
            drops.map((drop) => {
              const aggregatedOrders = aggregateOrders(drop);
              const pickedUpCount = drop.memberships.filter(m => m.collected).length;
              const totalOrders = drop.memberships.length;

              return (
                <Card key={drop.id}>
                  <CardHeader>
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <CardTitle>{drop.name}</CardTitle>
                        <p className="text-sm text-gray-600 mt-1">
                          Pickup: {new Date(drop.pickupAt).toLocaleTimeString('en-US', {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}{' '}
                          at {drop.pickupPoint.name}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <Badge variant={statusTone(drop.status)} className="whitespace-nowrap">{statusLabel(drop.status)}</Badge>
                        {NEXT_STEP[drop.status] && (
                          <Button
                            size="sm"
                            variant="primary"
                            loading={advancing === drop.id}
                            onClick={() => advanceBatch(drop.id, NEXT_STEP[drop.status]!.to)}
                          >
                            {NEXT_STEP[drop.status]!.label}
                          </Button>
                        )}
                      </div>
                    </div>
                    {batchError?.id === drop.id && (
                      <p role="alert" className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm font-semibold text-rose-800">{batchError.text}</p>
                    )}
                  </CardHeader>
                  <CardContent>
                    {/* Pickup Progress */}
                    <div className="mb-6 p-4 bg-gray-50 rounded-2xl">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm font-medium text-gray-700">
                          Pickup Progress
                        </span>
                        <span className="text-sm font-semibold text-gray-900">
                          {pickedUpCount} / {totalOrders} orders
                        </span>
                      </div>
                      <div className="sq-meter done">
                        <i style={{ width: `${totalOrders > 0 ? (pickedUpCount / totalOrders) * 100 : 0}%` }} />
                      </div>
                    </div>

                    {/* Order Summary */}
                    <div className="mb-6">
                      <h3 className="text-sm font-semibold text-gray-900 mb-3">
                        Order Summary
                      </h3>
                      <div className="space-y-2">
                        {aggregatedOrders.map((item, index) => (
                          <div
                            key={index}
                            className="flex items-center justify-between py-2 border-b border-gray-100 last:border-0"
                          >
                            <span className="text-sm text-gray-900">
                              {item.name}
                              <span className="text-gray-500 ml-2">({item.category})</span>
                            </span>
                            <span className="text-sm font-semibold text-gray-900">
                              × {item.quantity}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Individual Orders */}
                    <div>
                      <h3 className="text-sm font-semibold text-gray-900 mb-3">
                        Individual Orders
                      </h3>
                      <div className="space-y-3">
                        {drop.memberships.map((member) => (
                          <div
                            key={member.id}
                            className={`p-3 rounded-lg border-2 ${
                              member.collected
                                ? 'bg-green-50 border-green-200'
                                : 'bg-white border-gray-200'
                            }`}
                          >
                            <div className="flex items-start justify-between mb-2">
                              <div>
                                <div className="font-medium text-gray-900">
                                  {member.studentAlias}
                                </div>
                                {member.pickupCode && (
                                  <div className="text-xs font-mono text-gray-600 mt-1">
                                    Code: {member.pickupCode}
                                  </div>
                                )}
                              </div>
                              {member.collected ? (
                                <Badge variant="success">
                                  ✓ Picked Up
                                </Badge>
                              ) : (
                                <Badge variant="default">Pending</Badge>
                              )}
                            </div>
                            <div className="text-sm text-gray-600">
                              {member.orderItems.map((item, idx) => (
                                <div key={idx}>
                                  {item.quantity}× {item.menuItem.name}
                                </div>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })
          )}
        </div>
      </div>
    </main>
  );
}
