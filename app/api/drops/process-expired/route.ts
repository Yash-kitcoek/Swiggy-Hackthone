/**
 * Process Expired Drops Endpoint (admin / demo only)
 *
 * Expires drops that passed their cutoff without meeting the threshold, refunds every
 * participant (simulated, lib/refund.ts) and logs an `expired` event with the refunds.
 *
 * There is no external cron. The same logic (lib/drop-expiry.ts) also runs lazily whenever
 * drops are read (GET /api/drops, GET /api/drops/[id], the drop pages), and from the
 * "Process Expired Drops" button in the admin Demo Tools drawer.
 *
 * Requires the demo passcode in the x-demo-passcode header.
 */

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getClock } from '@/lib/clock';
import { processExpiredDrops } from '@/lib/drop-expiry';
import { requireDemoPasscode } from '@/lib/admin-auth';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  const denied = requireDemoPasscode(request);
  if (denied) return denied;

  try {
    const result = await processExpiredDrops(prisma, getClock());
    return NextResponse.json({ success: true, ...result });
  } catch (error) {
    console.error('Error processing expired drops:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to process expired drops' },
      { status: 500 }
    );
  }
}

// GET does the same, for manual triggering in demo mode, and needs the passcode too.
export async function GET(request: NextRequest) {
  if (process.env.DEMO_MODE !== 'true') {
    return NextResponse.json(
      { error: 'GET method only available in demo mode' },
      { status: 403 }
    );
  }
  return POST(request);
}
