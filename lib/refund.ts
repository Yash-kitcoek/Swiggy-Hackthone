/**
 * Refund Simulation Module
 * 
 * Simulates refund processing for failed drops and item substitutions.
 * In production, this would integrate with payment gateway APIs.
 */

export interface RefundSimulation {
  refundId: string;
  amount: number;
  reason: string;
  status: 'pending' | 'processed' | 'failed';
  processedAt?: Date;
}

export type RefundReason = 
  | 'drop_expired'
  | 'drop_cancelled'
  | 'item_unavailable'
  | 'drop_merged';

/**
 * Simulate a refund for a membership
 */
export async function simulateRefund(
  membershipId: string,
  amount: number,
  reason: RefundReason
): Promise<RefundSimulation> {
  // Simulate async refund processing
  const refundId = `ref_${Date.now()}_${Math.random().toString(36).substring(7)}`;
  
  // In production, this would call payment gateway API
  // await paymentGateway.initiateRefund({ ... });
  
  return {
    refundId,
    amount,
    reason,
    status: 'processed',
    processedAt: new Date(),
  };
}

/**
 * Calculate refund amount for a membership
 */
export function calculateRefundAmount(
  priceSnapshot: number,
  itemCount: number
): number {
  // Full refund for cancelled/expired drops
  return priceSnapshot * itemCount;
}

/**
 * Generate refund message for user
 */
export function getRefundMessage(reason: RefundReason): string {
  const messages: Record<RefundReason, string> = {
    drop_expired: 'This drop did not reach the minimum threshold and has been cancelled. You will receive a full refund.',
    drop_cancelled: 'This drop was cancelled by the restaurant or admin. You will receive a full refund.',
    item_unavailable: 'Some items in your order are unavailable. You will receive a partial refund.',
    drop_merged: 'This drop was merged with another. Your order has been transferred and pricing adjusted.',
  };
  
  return messages[reason] || 'You will receive a refund.';
}
