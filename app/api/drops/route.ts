import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { z } from 'zod';

const querySchema = z.object({
  campusId: z.string().optional(),
  status: z.enum(['OPEN', 'THRESHOLD_REACHED', 'CONFIRMED', 'PREPARING', 'READY', 'COMPLETED', 'EXPIRED', 'MERGED', 'CANCELLED']).optional(),
  search: z.string().optional(),
});

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const params = querySchema.parse({
      campusId: searchParams.get('campusId') || undefined,
      status: searchParams.get('status') || undefined,
      search: searchParams.get('search') || undefined,
    });

    const where: any = {};

    if (params.campusId) {
      where.campusId = params.campusId;
    }

    if (params.status) {
      where.status = params.status;
    }

    if (params.search) {
      where.OR = [
        { name: { contains: params.search, mode: 'insensitive' } },
        { description: { contains: params.search, mode: 'insensitive' } },
        { restaurant: { name: { contains: params.search, mode: 'insensitive' } } },
      ];
    }

    const drops = await prisma.drop.findMany({
      where,
      include: {
        restaurant: {
          select: {
            id: true,
            name: true,
            cuisine: true,
            rating: true,
          },
        },
        pickupPoint: {
          select: {
            id: true,
            name: true,
            location: true,
          },
        },
        campus: {
          select: {
            id: true,
            name: true,
            code: true,
          },
        },
        _count: {
          select: {
            memberships: true,
          },
        },
      },
      orderBy: [
        { status: 'asc' },
        { cutoffAt: 'asc' },
      ],
    });

    // Log event for analytics
    await prisma.event.create({
      data: {
        type: 'drops_listed',
        metadata: {
          count: drops.length,
          filters: params,
        },
      },
    });

    return NextResponse.json({
      success: true,
      data: drops,
      count: drops.length,
    });
  } catch (error) {
    console.error('Error fetching drops:', error);
    
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, error: 'Invalid query parameters', details: error.errors },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { success: false, error: 'Failed to fetch drops' },
      { status: 500 }
    );
  }
}
