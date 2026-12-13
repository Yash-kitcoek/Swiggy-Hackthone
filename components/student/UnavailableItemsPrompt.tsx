'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/Button';
import { ItemUnavailableModal } from '@/components/student/ItemUnavailableModal';

interface MenuItemLite {
  id: string;
  name: string;
  basePrice: number;
  imageUrl?: string | null;
  category: string;
}

export interface UnavailableOrderItem {
  orderItemId: string;
  menuItem: MenuItemLite;
  alternatives: MenuItemLite[];
}

interface UnavailableItemsPromptProps {
  dropId: string;
  membershipId: string;
  items: UnavailableOrderItem[];
}

/**
 * Shown on the confirmation page when the restaurant has marked one of the student's
 * items unavailable (Phase 3). Opens ItemUnavailableModal for each affected item in turn,
 * and calls POST /api/drops/[id]/substitute-item with the student's own membership.
 */
export function UnavailableItemsPrompt({ dropId, membershipId, items }: UnavailableItemsPromptProps) {
  const router = useRouter();
  const [open, setOpen] = useState(items.length > 0);
  const [error, setError] = useState('');
  const current = items[0];

  if (!current) return null;

  const send = async (body: Record<string, string>) => {
    setError('');
    const res = await fetch(`/api/drops/${encodeURIComponent(dropId)}/substitute-item`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ membershipId, orderItemId: current.orderItemId, ...body }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || data.success === false) {
      const message = data.error || 'Could not update your order. Please try again.';
      setError(message);
      throw new Error(message);
    }
    router.refresh();
  };

  return (
    <>
      <div role="alert" className="mb-6 rounded-lg border border-red-200 bg-red-50 p-4">
        <p className="font-semibold text-red-900">
          {items.length === 1
            ? `${current.menuItem.name} is no longer available.`
            : `${items.length} items in your order are no longer available.`}
        </p>
        <p className="mt-1 text-sm text-red-800">
          Choose a replacement or remove it for a refund.
        </p>
        {error && <p className="mt-2 text-sm text-red-700">{error}</p>}
        {!open && (
          <Button variant="outline" className="mt-3" onClick={() => setOpen(true)}>
            Choose now
          </Button>
        )}
      </div>

      {open && (
        <ItemUnavailableModal
          key={current.orderItemId}
          unavailableItem={current.menuItem}
          suggestedAlternatives={current.alternatives}
          onSubstitute={(substituteItemId) => send({ action: 'substitute', substituteItemId })}
          onRemove={() => send({ action: 'remove' })}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}
