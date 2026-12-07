'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input, TextArea } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';
import { LoadingPage } from '@/components/ui/LoadingSpinner';

interface MenuItem {
  id: string;
  name: string;
  basePrice: number;
  dietary: string[];
  description?: string;
}

interface DropData {
  id: string;
  name: string;
  restaurant: {
    name: string;
    menuItems: MenuItem[];
  };
  pricing: {
    currentPrice: number;
  };
  status: string;
}

export default function JoinDropPage({ params }: { params: { id: string } }) {
  const router = useRouter();
  const [drop, setDrop] = useState<DropData | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  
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
      
      if (data.success) {
        setDrop(data.data);
        
        // Check if can join
        if (!data.data.canJoin.allowed) {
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

  function calculateTotal() {
    if (!drop) return 0;
    
    const itemsTotal = Object.entries(selectedItems).reduce((sum, [itemId, qty]) => {
      const item = drop.restaurant.menuItems.find(i => i.id === itemId);
      return sum + (item?.basePrice || 0) * qty;
    }, 0);
    
    return itemsTotal + drop.pricing.currentPrice;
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
              <h2 className="text-lg font-semibold text-gray-900 mb-2">Cannot Join Drop</h2>
              <p className="text-gray-600">{error}</p>
              <Button
                variant="outline"
                className="mt-4"
                onClick={() => router.push(`/drops/${params.id}`)}
              >
                Go Back
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  const selectedItemsCount = Object.values(selectedItems).reduce((a, b) => a + b, 0);

  // Group items by category
  const menuByCategory = drop.restaurant.menuItems.reduce((acc, item) => {
    const category = 'All Items'; // Simplified for now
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
                  {items.map((item) => {
                    const qty = selectedItems[item.id] || 0;
                    return (
                      <div
                        key={item.id}
                        className="flex items-center justify-between py-3 border-b border-gray-100 last:border-0"
                      >
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <h4 className="font-medium text-gray-900">{item.name}</h4>
                            {item.dietary.includes('veg') && (
                              <span className="inline-flex items-center justify-center w-4 h-4 border-2 border-green-600">
                                <span className="w-2 h-2 rounded-full bg-green-600"></span>
                              </span>
                            )}
                          </div>
                          <p className="text-sm text-gray-600">₹{item.basePrice}</p>
                        </div>
                        <div className="flex items-center gap-3">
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
                                className="w-8 h-8 rounded-full border border-gray-300 flex items-center justify-center hover:bg-gray-100"
                              >
                                −
                              </button>
                              <span className="w-8 text-center font-medium">{qty}</span>
                              <button
                                onClick={() => updateQuantity(item.id, 1)}
                                className="w-8 h-8 rounded-full border border-primary-600 text-primary-600 flex items-center justify-center hover:bg-primary-50"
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

        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4">
            <p className="text-red-800">{error}</p>
          </div>
        )}
      </div>

      {/* Fixed Bottom Bar */}
      {selectedItemsCount > 0 && (
        <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 shadow-lg z-20">
          <div className="max-w-4xl mx-auto px-4 py-4">
            <div className="flex items-center justify-between mb-3">
              <div>
                <div className="text-sm text-gray-600">
                  {selectedItemsCount} {selectedItemsCount === 1 ? 'item' : 'items'}
                </div>
                <div className="text-2xl font-bold text-gray-900">
                  ₹{calculateTotal()}
                </div>
                <div className="text-xs text-gray-500">
                  Includes ₹{drop.pricing.currentPrice} group fee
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
              >
                Confirm & Join
              </Button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
