import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/db';

// Kitchen moves a confirmed batch forward: CONFIRMED → PREPARING → READY.
// Forward-only, one step at a time, and only for the restaurant that owns the drop.
// (Like pickup validation, the demo restaurant board has no login; see README.)

const NEXT: Record<string, 'PREPARING' | 'READY'> = {
  CONFIRMED: 'PREPARING',
  PREPARING: 'READY',
};

const bodySchema = z.object({
  restaurantId: z.string().min(1),
  to: z.enum(['PREPARING', 'READY']),
});

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  let body: z.infer<typeof bodySchema>;
  try {
    body = bodySchema.parse(await request.json());
  } catch {
    return NextResponse.json({ success: false, error: 'restaurantId and a target status are required' }, { status: 400 });
  }

  try {
    const drop = await prisma.drop.findUnique({ where: { id }, select: { id: true, status: true, restaurantId: true } });
    if (!drop || drop.restaurantId !== body.restaurantId) {
      return NextResponse.json({ success: false, error: 'Drop not found for this restaurant' }, { status: 404 });
    }
    if (NEXT[drop.status] !== body.to) {
      return NextResponse.json(
        { success: false, error: `A ${drop.status.toLowerCase()} batch can't move to ${body.to.toLowerCase()}` },
        { status: 409 }
      );
    }

    // Conditional update so two clicks (or two staff) can't both apply the same step.
    const updated = await prisma.drop.updateMany({
      where: { id, status: drop.status },
      data: { status: body.to },
    });
    if (updated.count === 0) {
      return NextResponse.json({ success: false, error: 'This batch was just updated. Refresh and try again.' }, { status: 409 });
    }

    await prisma.event.create({
      data: { type: body.to === 'READY' ? 'batch_ready' : 'batch_preparing', dropId: id, metadata: { from: drop.status } },
    });

    return NextResponse.json({ success: true, status: body.to });
  } catch (error) {
    console.error('Failed to update batch status:', error);
    return NextResponse.json({ success: false, error: 'Failed to update batch status' }, { status: 500 });
  }
}
