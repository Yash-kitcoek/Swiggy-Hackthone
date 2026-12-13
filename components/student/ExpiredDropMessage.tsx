/**
 * Expired Drop Message Component
 * 
 * Shown to users when a drop expires due to threshold not being met.
 * Provides clear explanation and option to order individually.
 */

'use client';

import { Button } from '@/components/ui/Button';
import { Card, CardContent } from '@/components/ui/Card';

interface ExpiredDropMessageProps {
  dropName: string;
  threshold: number;
  actualCount: number;
  restaurantId: string;
  restaurantName: string;
  refundAmount?: number;
  onOrderIndividually?: () => void;
}

export function ExpiredDropMessage({
  dropName,
  threshold,
  actualCount,
  restaurantId,
  restaurantName,
  refundAmount,
  onOrderIndividually,
}: ExpiredDropMessageProps) {
  return (
    <Card className="border-orange-200 bg-orange-50">
      <CardContent className="p-6">
        {/* Icon and Title */}
        <div className="flex items-start gap-4">
          <div className="flex-shrink-0 w-12 h-12 rounded-full bg-orange-100 flex items-center justify-center">
            <svg
              className="w-6 h-6 text-orange-600"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
          </div>

          <div className="flex-1">
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              Drop Expired: Threshold Not Met
            </h3>

            <div className="space-y-3 text-sm text-gray-700">
              <p>
                Unfortunately, <strong>{dropName}</strong> did not reach the minimum
                number of participants needed to proceed.
              </p>

              <div className="flex items-center gap-6 p-3 bg-white rounded-md">
                <div>
                  <div className="text-xs text-gray-500">Required</div>
                  <div className="text-lg font-semibold text-gray-900">
                    {threshold} students
                  </div>
                </div>
                <div className="text-gray-400">→</div>
                <div>
                  <div className="text-xs text-gray-500">Actual</div>
                  <div className="text-lg font-semibold text-orange-600">
                    {actualCount} students
                  </div>
                </div>
              </div>

              {refundAmount !== undefined && (
                <div className="p-3 bg-green-50 border border-green-200 rounded-md">
                  <div className="flex items-center gap-2 text-green-800">
                    <svg
                      className="w-5 h-5"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                      />
                    </svg>
                    <div>
                      <strong>Full refund processed:</strong> ₹{refundAmount}
                    </div>
                  </div>
                  <p className="text-xs text-green-700 mt-1 ml-7">
                    Your payment will be refunded within 3-5 business days.
                  </p>
                </div>
              )}

              <p className="text-gray-600">
                Group drops require a minimum number of participants to make bulk
                ordering viable for the restaurant. You can still order from{' '}
                <strong>{restaurantName}</strong> individually through regular Swiggy.
              </p>
            </div>

            {/* Actions */}
            <div className="flex items-center gap-3 mt-4">
{onOrderIndividually && (
              <Button
                variant="primary"
                onClick={onOrderIndividually}
                className="flex items-center gap-2"
              >
                <svg
                  className="w-4 h-4"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z"
                  />
                </svg>
                Order Individually Instead
              </Button>
              )}

              <Button
                variant="outline"
                onClick={() => window.location.href = '/drops'}
              >
                Browse Other Drops
              </Button>
            </div>

            {/* Help Text */}
            <p className="text-xs text-gray-500 mt-4">
              💡 Tip: Try creating or joining drops earlier to give more time for
              others to join. Drops with longer windows tend to reach threshold more
              often.
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
