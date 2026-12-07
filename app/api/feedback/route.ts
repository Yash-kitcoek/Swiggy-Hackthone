import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { z } from 'zod';

const feedbackSchema = z.object({
  membershipId: z.string(),
  rating: z.number().int().min(1).max(5),
  issueType: z.enum(['late', 'wrong_item', 'quality', 'missing_item', 'other', 'none']).optional(),
  comment: z.string().max(500).optional(),
  wouldOrderAnyway: z.enum(['yes', 'no', 'unsure']),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const validated = feedbackSchema.parse(body);

    // Check if feedback already exists
    const existing = await prisma.feedback.findUnique({
      where: { membershipId: validated.membershipId },
    });

    if (existing) {
      return NextResponse.json(
        { success: false, error: 'Feedback already submitted' },
        { status: 400 }
      );
    }

    // Verify membership exists and is collected
    const membership = await prisma.membership.findUnique({
      where: { id: validated.membershipId },
      include: {
        drop: true,
      },
    });

    if (!membership) {
      return NextResponse.json(
        { success: false, error: 'Membership not found' },
        { status: 404 }
      );
    }

    if (!membership.collected) {
      return NextResponse.json(
        { success: false, error: 'Order not yet collected' },
        { status: 400 }
      );
    }

    // Create feedback
    const feedback = await prisma.feedback.create({
      data: {
        membershipId: validated.membershipId,
        rating: validated.rating,
        issueType: validated.issueType,
        comment: validated.comment,
        wouldOrderAnyway: validated.wouldOrderAnyway,
      },
    });

    // Log event
    await prisma.event.create({
      data: {
        type: 'survey_submitted',
        dropId: membership.dropId,
        studentId: membership.studentId,
        metadata: {
          feedbackId: feedback.id,
          rating: validated.rating,
          wouldOrderAnyway: validated.wouldOrderAnyway,
        },
      },
    });

    return NextResponse.json({
      success: true,
      data: feedback,
      message: 'Thank you for your feedback!',
    });
  } catch (error) {
    console.error('Error submitting feedback:', error);

    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, error: 'Invalid feedback data', details: error.errors },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { success: false, error: 'Failed to submit feedback' },
      { status: 500 }
    );
  }
}
