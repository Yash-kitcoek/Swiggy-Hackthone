/**
 * Item Unavailable Modal Component
 * 
 * Shown when restaurant marks an item as unavailable.
 * Allows student to choose replacement or removal with refund.
 */

'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Card, CardContent } from '@/components/ui/Card';

interface MenuItem {
  id: string;
  name: string;
  basePrice: number;
  imageUrl?: string | null;
  category: string;
}

interface ItemUnavailableModalProps {
  unavailableItem: MenuItem;
  suggestedAlternatives: MenuItem[];
  onSubstitute: (substituteItemId: string) => Promise<void>;
  onRemove: () => Promise<void>;
  onClose: () => void;
}

export function ItemUnavailableModal({
  unavailableItem,
  suggestedAlternatives,
  onSubstitute,
  onRemove,
  onClose,
}: ItemUnavailableModalProps) {
  const [selectedSubstitute, setSelectedSubstitute] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubstitute = async () => {
    if (!selectedSubstitute) return;
    
    setLoading(true);
    try {
      await onSubstitute(selectedSubstitute);
      onClose();
    } catch (error) {
      console.error('Error substituting item:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleRemove = async () => {
    setLoading(true);
    try {
      await onRemove();
      onClose();
    } catch (error) {
      console.error('Error removing item:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <Card className="max-w-2xl w-full max-h-[90vh] overflow-auto">
        <CardContent className="p-6">
          {/* Header */}
          <div className="flex items-start justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center">
                <svg
                  className="w-5 h-5 text-red-600"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              </div>
              <div>
                <h2 className="text-xl font-bold text-gray-900">
                  Item No Longer Available
                </h2>
                <p className="text-sm text-gray-600">
                  The restaurant cannot prepare this item
                </p>
              </div>
            </div>
          </div>

          {/* Unavailable Item */}
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
            <div className="flex items-center gap-3">
              {unavailableItem.imageUrl && (
                <img
                  src={unavailableItem.imageUrl}
                  alt={unavailableItem.name}
                  className="w-16 h-16 rounded object-cover"
                />
              )}
              <div className="flex-1">
                <h3 className="font-semibold text-gray-900">
                  {unavailableItem.name}
                </h3>
                <p className="text-sm text-gray-600">
                  {unavailableItem.category} · ₹{unavailableItem.basePrice}
                </p>
              </div>
              <div className="text-red-600 font-semibold text-sm">
                Unavailable
              </div>
            </div>
          </div>

          {/* Options */}
          <div className="space-y-6">
            {/* Option 1: Choose Replacement */}
            {suggestedAlternatives.length > 0 && (
              <div>
                <h3 className="font-semibold text-gray-900 mb-3">
                  Option 1: Choose a Replacement
                </h3>
                <div className="space-y-2">
                  {suggestedAlternatives.map((item) => (
                    <label
                      key={item.id}
                      className={`flex items-center gap-3 p-3 border-2 rounded-lg cursor-pointer transition-colors ${
                        selectedSubstitute === item.id
                          ? 'border-primary-500 bg-primary-50'
                          : 'border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      <input
                        type="radio"
                        name="substitute"
                        value={item.id}
                        checked={selectedSubstitute === item.id}
                        onChange={(e) => setSelectedSubstitute(e.target.value)}
                        className="w-4 h-4"
                      />
                      {item.imageUrl && (
                        <img
                          src={item.imageUrl}
                          alt={item.name}
                          className="w-12 h-12 rounded object-cover"
                        />
                      )}
                      <div className="flex-1">
                        <div className="font-medium text-gray-900">{item.name}</div>
                        <div className="text-sm text-gray-600">
                          {item.category} · ₹{item.basePrice}
                        </div>
                      </div>
                      {item.basePrice !== unavailableItem.basePrice && (
                        <div
                          className={`text-sm font-semibold ${
                            item.basePrice > unavailableItem.basePrice
                              ? 'text-orange-600'
                              : 'text-green-600'
                          }`}
                        >
                          {item.basePrice > unavailableItem.basePrice ? '+' : ''}
                          ₹{item.basePrice - unavailableItem.basePrice}
                        </div>
                      )}
                    </label>
                  ))}
                </div>
                <Button
                  variant="primary"
                  onClick={handleSubstitute}
                  disabled={!selectedSubstitute || loading}
                  className="w-full mt-3"
                >
                  {loading ? 'Processing...' : 'Confirm Replacement'}
                </Button>
              </div>
            )}

            {/* Divider */}
            {suggestedAlternatives.length > 0 && (
              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-gray-200"></div>
                </div>
                <div className="relative flex justify-center text-sm">
                  <span className="px-2 bg-white text-gray-500">or</span>
                </div>
              </div>
            )}

            {/* Option 2: Remove and Get Refund */}
            <div>
              <h3 className="font-semibold text-gray-900 mb-3">
                Option 2: Remove Item & Get Refund
              </h3>
              <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 mb-3">
                <div className="flex items-center gap-2 text-gray-700">
                  <svg
                    className="w-5 h-5 text-green-600"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                    />
                  </svg>
                  <div>
                    <div className="font-medium">
                      You'll receive ₹{unavailableItem.basePrice} refund
                    </div>
                    <div className="text-xs text-gray-600">
                      Processed within 3-5 business days
                    </div>
                  </div>
                </div>
              </div>
              <Button
                variant="outline"
                onClick={handleRemove}
                disabled={loading}
                className="w-full"
              >
                {loading ? 'Processing...' : 'Remove Item & Refund'}
              </Button>
            </div>
          </div>

          {/* Close Button */}
          <div className="mt-6 pt-6 border-t border-gray-200">
            <Button
              variant="ghost"
              onClick={onClose}
              disabled={loading}
              className="w-full"
            >
              I'll Decide Later
            </Button>
          </div>

          {/* Note */}
          <p className="text-xs text-gray-500 mt-4 text-center">
            💡 You must choose an option before the drop is ready for pickup.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
