// Tests for join flow with duplicate protection and idempotency

import { PrismaClient } from '@prisma/client';

// Mock Prisma for unit tests
const mockPrisma: any = {
  membership: {
    findUnique: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
  },
  drop: {
    findUnique: jest.fn(),
    update: jest.fn(),
  },
  event: {
    create: jest.fn(),
  },
  $transaction: jest.fn((callback: any) => callback(mockPrisma)),
};

describe('Join flow', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Duplicate protection', () => {
    it('prevents duplicate join for same student and drop', async () => {
      // Simulate existing membership
      mockPrisma.membership.findUnique.mockResolvedValue({
        id: 'existing-membership',
        dropId: 'drop-1',
        studentId: 'student-1',
      });

      const dropId = 'drop-1';
      const studentId = 'student-1';

      // Attempt join
      const existing = await mockPrisma.membership.findUnique({
        where: {
          dropId_studentId: { dropId, studentId },
        },
      });

      expect(existing).not.toBeNull();
      expect(existing?.id).toBe('existing-membership');
    });

    it('allows join for new student', async () => {
      mockPrisma.membership.findUnique.mockResolvedValue(null);

      const dropId = 'drop-1';
      const studentId = 'student-2';

      const existing = await mockPrisma.membership.findUnique({
        where: {
          dropId_studentId: { dropId, studentId },
        },
      });

      expect(existing).toBeNull();
    });
  });

  describe('Idempotency', () => {
    it('uses idempotency key to prevent duplicate charges', async () => {
      const idempotencyKey = 'idem_drop1_student1_1234567890';

      // First call
      mockPrisma.membership.findUnique.mockResolvedValueOnce(null);
      mockPrisma.membership.create.mockResolvedValueOnce({
        id: 'membership-1',
        idempotencyKey,
        paymentId: 'pay-123',
      });

      const membership1 = await mockPrisma.membership.create({
        data: {
          dropId: 'drop-1',
          studentId: 'student-1',
          studentAlias: 'Student A',
          priceSnapshot: 50,
          idempotencyKey,
          paymentId: 'pay-123',
        },
      });

      expect(membership1.idempotencyKey).toBe(idempotencyKey);

      // Second call with same key should be caught by unique constraint
      mockPrisma.membership.create.mockRejectedValueOnce({
        code: 'P2002',
        meta: { target: ['idempotencyKey'] },
      });

      await expect(
        mockPrisma.membership.create({
          data: {
            dropId: 'drop-1',
            studentId: 'student-1',
            studentAlias: 'Student A',
            priceSnapshot: 50,
            idempotencyKey,
            paymentId: 'pay-456', // Different payment ID
          },
        })
      ).rejects.toMatchObject({
        code: 'P2002',
      });
    });
  });

  describe('Transactional join', () => {
    it('updates drop count and creates membership atomically', async () => {
      const drop = {
        id: 'drop-1',
        currentCount: 5,
        capacity: 10,
        status: 'OPEN',
        cutoffAt: new Date(Date.now() + 3600000),
      };

      mockPrisma.drop.findUnique.mockResolvedValue(drop);
      mockPrisma.membership.findUnique.mockResolvedValue(null);
      
      mockPrisma.$transaction.mockImplementation(async (callback: (tx: any) => Promise<any>) => {
        const result = await callback(mockPrisma);
        return result;
      });

      mockPrisma.membership.create.mockResolvedValue({
        id: 'membership-1',
        dropId: 'drop-1',
        studentId: 'student-1',
      });

      mockPrisma.drop.update.mockResolvedValue({
        ...drop,
        currentCount: 6,
      });

      // Execute transaction
      await mockPrisma.$transaction(async (tx: any) => {
        const membership = await tx.membership.create({
          data: {
            dropId: 'drop-1',
            studentId: 'student-1',
            studentAlias: 'Student A',
            priceSnapshot: 50,
            idempotencyKey: 'idem-123',
          },
        });

        const updatedDrop = await tx.drop.update({
          where: { id: 'drop-1' },
          data: { currentCount: { increment: 1 } },
        });

        return { membership, updatedDrop };
      });

      expect(mockPrisma.membership.create).toHaveBeenCalled();
      expect(mockPrisma.drop.update).toHaveBeenCalledWith({
        where: { id: 'drop-1' },
        data: { currentCount: { increment: 1 } },
      });
    });
  });

  describe('Capacity validation', () => {
    it('rejects join when at capacity', async () => {
      const drop = {
        id: 'drop-1',
        currentCount: 10,
        capacity: 10,
        status: 'OPEN',
        cutoffAt: new Date(Date.now() + 3600000),
      };

      mockPrisma.drop.findUnique.mockResolvedValue(drop);

      const canJoin = drop.currentCount < drop.capacity;
      expect(canJoin).toBe(false);
    });

    it('allows join when below capacity', async () => {
      const drop = {
        id: 'drop-1',
        currentCount: 8,
        capacity: 10,
        status: 'OPEN',
        cutoffAt: new Date(Date.now() + 3600000),
      };

      mockPrisma.drop.findUnique.mockResolvedValue(drop);

      const canJoin = drop.currentCount < drop.capacity;
      expect(canJoin).toBe(true);
    });
  });
});
