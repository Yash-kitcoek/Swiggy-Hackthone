/**
 * @jest-environment node
 */
import { NextRequest } from 'next/server';

const mockDb = {
  drop: { findUnique: jest.fn(), updateMany: jest.fn() },
  membership: { findFirst: jest.fn(), update: jest.fn(), count: jest.fn() },
  event: { create: jest.fn() },
};
jest.mock('@/lib/db', () => ({
  __esModule: true,
  get prisma() { return mockDb; },
  get default() { return mockDb; },
}));

import { POST as advance } from '@/app/api/restaurant/drops/[id]/status/route';
import { POST as validate } from '@/app/api/restaurant/validate-pickup/route';

const post = (url: string, body: unknown) =>
  new NextRequest(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
const params = (id: string) => ({ params: Promise.resolve({ id }) });

beforeEach(() => {
  jest.clearAllMocks();
  mockDb.event.create.mockResolvedValue({});
  mockDb.drop.updateMany.mockResolvedValue({ count: 1 });
});

describe('kitchen batch status', () => {
  it('moves a confirmed batch to preparing, then preparing to ready', async () => {
    mockDb.drop.findUnique.mockResolvedValueOnce({ id: 'd1', status: 'CONFIRMED', restaurantId: 'r1' });
    let res = await advance(post('http://x/api/restaurant/drops/d1/status', { restaurantId: 'r1', to: 'PREPARING' }), params('d1'));
    expect(res.status).toBe(200);
    expect(mockDb.drop.updateMany).toHaveBeenCalledWith({ where: { id: 'd1', status: 'CONFIRMED' }, data: { status: 'PREPARING' } });

    mockDb.drop.findUnique.mockResolvedValueOnce({ id: 'd1', status: 'PREPARING', restaurantId: 'r1' });
    res = await advance(post('http://x/api/restaurant/drops/d1/status', { restaurantId: 'r1', to: 'READY' }), params('d1'));
    expect(res.status).toBe(200);
    expect((await res.json()).status).toBe('READY');
  });

  it('refuses to skip a step or go backwards', async () => {
    mockDb.drop.findUnique.mockResolvedValue({ id: 'd1', status: 'CONFIRMED', restaurantId: 'r1' });
    const res = await advance(post('http://x/api/restaurant/drops/d1/status', { restaurantId: 'r1', to: 'READY' }), params('d1'));
    expect(res.status).toBe(409);
    expect(mockDb.drop.updateMany).not.toHaveBeenCalled();
  });

  it("refuses another restaurant's batch", async () => {
    mockDb.drop.findUnique.mockResolvedValue({ id: 'd1', status: 'CONFIRMED', restaurantId: 'r1' });
    const res = await advance(post('http://x/api/restaurant/drops/d1/status', { restaurantId: 'other', to: 'PREPARING' }), params('d1'));
    expect(res.status).toBe(404);
  });

  it('reports a conflict when the batch changed in the meantime', async () => {
    mockDb.drop.findUnique.mockResolvedValue({ id: 'd1', status: 'CONFIRMED', restaurantId: 'r1' });
    mockDb.drop.updateMany.mockResolvedValue({ count: 0 });
    const res = await advance(post('http://x/api/restaurant/drops/d1/status', { restaurantId: 'r1', to: 'PREPARING' }), params('d1'));
    expect(res.status).toBe(409);
    expect(mockDb.event.create).not.toHaveBeenCalled();
  });
});

describe('pickup validation', () => {
  const order = (over: Record<string, unknown> = {}) => ({
    id: 'm1', dropId: 'd1', studentId: 's1', studentAlias: 'Student A', pickupCode: 'ABC123', collected: false,
    drop: { id: 'd1', status: 'READY' }, ...over,
  });

  it('hands over a ready order and completes the batch when it was the last one', async () => {
    mockDb.membership.findFirst.mockResolvedValue(order());
    mockDb.membership.update.mockResolvedValue({ collected: true });
    mockDb.membership.count.mockResolvedValue(0);
    const res = await validate(post('http://x/api/restaurant/validate-pickup', { pickupCode: 'abc123', restaurantId: 'r1' }));
    const body = await res.json();
    expect(res.status).toBe(200);
    expect(body.batchCompleted).toBe(true);
    expect(mockDb.drop.updateMany).toHaveBeenCalledWith({ where: { id: 'd1', status: 'READY' }, data: { status: 'COMPLETED' } });
  });

  it('explains when the batch is not ready yet', async () => {
    mockDb.membership.findFirst.mockResolvedValue(order({ drop: { id: 'd1', status: 'PREPARING' } }));
    const res = await validate(post('http://x/api/restaurant/validate-pickup', { pickupCode: 'ABC123', restaurantId: 'r1' }));
    expect(res.status).toBe(409);
    expect((await res.json()).error).toMatch(/isn't ready yet/);
    expect(mockDb.membership.update).not.toHaveBeenCalled();
  });

  it('explains when the order was already picked up', async () => {
    mockDb.membership.findFirst.mockResolvedValue(order({ collected: true }));
    const res = await validate(post('http://x/api/restaurant/validate-pickup', { pickupCode: 'ABC123', restaurantId: 'r1' }));
    expect(res.status).toBe(409);
    expect((await res.json()).error).toMatch(/already picked up/);
  });

  it('rejects an unknown code', async () => {
    mockDb.membership.findFirst.mockResolvedValue(null);
    const res = await validate(post('http://x/api/restaurant/validate-pickup', { pickupCode: 'ZZZ999', restaurantId: 'r1' }));
    expect(res.status).toBe(404);
  });
});
