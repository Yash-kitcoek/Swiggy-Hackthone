import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getClock } from '@/lib/clock';
import { syncDropStatus } from '@/lib/drop-expiry';
import { inviteRejectionFor, isValidInviteTokenFormat } from '@/lib/invite';

export const dynamic = 'force-dynamic';

/**
 * GET /i/[token]  (the link the "Copy invite link" button shares)
 *
 * Not a page: it resolves the token and redirects to the existing join page,
 * /drops/[id]/join. Expired, cancelled and merged drops are sent there with
 * ?invite=<reason>, which the join page turns into a clear message.
 * Unknown tokens go to /drops?invite=invalid.
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ token: string }> }
) {
  const { token } = await params;
  const to = (path: string) => NextResponse.redirect(new URL(path, request.url), 307);

  if (!isValidInviteTokenFormat(token)) {
    return to('/drops?invite=invalid');
  }

  try {
    const drop = await prisma.drop.findUnique({
      where: { inviteToken: token },
      select: {
        id: true,
        status: true,
        threshold: true,
        capacity: true,
        currentCount: true,
        priceTiers: true,
        cutoffAt: true,
        pickupAt: true,
        pickupDeadline: true,
      },
    });

    if (!drop) {
      return to('/drops?invite=invalid');
    }

    const status = await syncDropStatus(prisma, drop, getClock());
    const rejection = inviteRejectionFor(status);
    const joinPath = `/drops/${encodeURIComponent(drop.id)}/join`;

    return to(rejection ? `${joinPath}?invite=${rejection}` : `${joinPath}?invite=ok`);
  } catch (error) {
    console.error('Error resolving invite link:', error);
    return to('/drops?invite=invalid');
  }
}
