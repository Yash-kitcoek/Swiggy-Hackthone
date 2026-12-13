/**
 * @jest-environment node
 */
import { NextRequest } from 'next/server';

const mockDb = {
  drop: {
    findUnique: jest.fn(),
    updateMany: jest.fn(),
  },
  event: { create: jest.fn() },
  membership: { findMany: jest.fn() },
};

jest.mock('@/lib/db', () => ({
  __esModule: true,
  get prisma() { return mockDb; },
  get default() { return mockDb; },
}));

import { GET } from '@/app/api/drops/invite/[token]/route';
import { GET as REDIRECT } from '@/app/i/[token]/route';
import { useMockClock, useRealClock } from '@/lib/clock';

const TOKEN = 'AbCdEfGhIjKlMnOpQrStUvWx';
const NOW = new Date('2026-12-08T12:00:00Z');
const hours = (h: number) => new Date(NOW.getTime() + h * 3600_000);

// The mock returns MORE than the route selects, including personal data, to prove the
// response is built from a whitelist and nothing leaks even if the select changes.
function dropRow(overrides: Record<string, unknown> = {}) {
  return {
    id: 'drop_123',
    name: 'Sunday Night Pizza Party',
    status: 'OPEN',
    threshold: 8,
    capacity: 15,
    currentCount: 6,
    priceTiers: [
      { minStudents: 1, pricePerPerson: 50 },
      { minStudents: 8, pricePerPerson: 40 },
    ],
    cutoffAt: hours(2),
    pickupAt: hours(3),
    pickupDeadline: hours(4),
    inviteToken: TOKEN,
    campusId: 'campus_secret_id',
    restaurantId: 'rest_secret_id',
    pickupPointId: 'pp_secret_id',
    restaurant: { id: 'rest_secret_id', name: "Domino's", cuisine: 'Pizza' },
    pickupPoint: { id: 'pp_secret_id', name: 'Hostel A gate', location: 'North campus' },
    memberships: [
      {
        id: 'mem_1',
        studentId: 'sim_student_9876543210',
        studentAlias: 'Student A',
        pickupCode: 'K7Q2PX',
        paymentId: 'sim_pay_1',
        idempotencyKey: 'join_x',
      },
    ],
    ...overrides,
  };
}

const call = (token: string) =>
  GET(new NextRequest(`http://localhost/api/drops/invite/${token}`), { params: Promise.resolve({ token }) });

beforeEach(() => {
  jest.clearAllMocks();
  useMockClock(NOW);
  mockDb.drop.updateMany.mockResolvedValue({ count: 1 });
  mockDb.event.create.mockResolvedValue({});
  mockDb.membership.findMany.mockResolvedValue([]);
});
afterAll(() => useRealClock());

describe('GET /api/drops/invite/[token]', () => {
  it('returns only public drop info', async () => {
    mockDb.drop.findUnique.mockResolvedValue(dropRow());
    const res = await call(TOKEN);
    expect(res.status).toBe(200);
    const body = await res.json();

    expect(body.data).toMatchObject({
      dropId: 'drop_123',
      name: 'Sunday Night Pizza Party',
      status: 'OPEN',
      restaurant: { name: "Domino's", cuisine: 'Pizza' },
      pickupPoint: { name: 'Hostel A gate', location: 'North campus' },
      currentCount: 6,
      threshold: 8,
      studentsNeeded: 2,
      price: { current: 50 },
    });
    expect(Object.keys(body.data).sort()).toEqual(
      ['canJoin', 'capacity', 'currentCount', 'cutoffAt', 'dropId', 'name', 'pickupAt', 'pickupPoint', 'price', 'restaurant', 'status', 'studentsNeeded', 'threshold'].sort()
    );
  });

  it('never returns personal data, pickup codes, membership data or other internal ids', async () => {
    mockDb.drop.findUnique.mockResolvedValue(dropRow());
    const text = JSON.stringify(await (await call(TOKEN)).json());
    for (const leak of [
      'memberships', 'studentId', 'studentAlias', 'Student A', 'sim_student_9876543210',
      'pickupCode', 'K7Q2PX', 'paymentId', 'sim_pay_1', 'idempotencyKey',
      'inviteToken', TOKEN, 'campus_secret_id', 'rest_secret_id', 'pp_secret_id', 'pickupDeadline',
    ]) {
      expect(text).not.toContain(leak);
    }
  });

  it('looks the drop up by token only', async () => {
    mockDb.drop.findUnique.mockResolvedValue(dropRow());
    await call(TOKEN);
    expect(mockDb.drop.findUnique).toHaveBeenCalledWith(expect.objectContaining({ where: { inviteToken: TOKEN } }));
    const select = mockDb.drop.findUnique.mock.calls[0][0].select;
    expect(select.memberships).toBeUndefined();
  });

  it('returns 404 for an unknown token', async () => {
    mockDb.drop.findUnique.mockResolvedValue(null);
    const res = await call(TOKEN);
    expect(res.status).toBe(404);
    expect((await res.json()).reason).toBe('invalid');
  });

  it('returns 404 for a malformed token without querying the database', async () => {
    const res = await call('not-a-token');
    expect(res.status).toBe(404);
    expect(mockDb.drop.findUnique).not.toHaveBeenCalled();
  });

  it('rejects an expired drop with a clear message', async () => {
    mockDb.drop.findUnique.mockResolvedValue(dropRow({ status: 'EXPIRED' }));
    const res = await call(TOKEN);
    expect(res.status).toBe(410);
    const body = await res.json();
    expect(body).toMatchObject({ success: false, reason: 'expired', data: { status: 'EXPIRED' } });
    expect(body.error).toMatch(/expired/i);
  });

  it('expires a drop lazily when its cutoff has passed below threshold, and shows that state', async () => {
    mockDb.drop.findUnique.mockResolvedValue(
      dropRow({ status: 'OPEN', currentCount: 3, cutoffAt: hours(-1), pickupAt: hours(1), pickupDeadline: hours(2) })
    );
    const res = await call(TOKEN);
    expect(res.status).toBe(410);
    expect((await res.json()).data.status).toBe('EXPIRED');
    expect(mockDb.drop.updateMany).toHaveBeenCalledWith({
      where: { id: 'drop_123', status: 'OPEN' },
      data: { status: 'EXPIRED' },
    });
  });

  it.each([
    ['CANCELLED', 'cancelled'],
    ['MERGED', 'merged'],
  ])('rejects a %s drop', async (status, reason) => {
    mockDb.drop.findUnique.mockResolvedValue(dropRow({ status }));
    const res = await call(TOKEN);
    expect(res.status).toBe(410);
    expect((await res.json()).reason).toBe(reason);
  });
});

describe('GET /i/[token] (invite link redirect)', () => {
  const go = (token: string) =>
    REDIRECT(new NextRequest(`http://localhost/i/${token}`), { params: Promise.resolve({ token }) });

  it('opens the existing join page for a valid token', async () => {
    mockDb.drop.findUnique.mockResolvedValue(dropRow());
    const res = await go(TOKEN);
    expect(res.status).toBe(307);
    expect(res.headers.get('location')).toBe('http://localhost/drops/drop_123/join?invite=ok');
  });

  it('sends an expired drop to the join page with the expired reason', async () => {
    mockDb.drop.findUnique.mockResolvedValue(dropRow({ status: 'EXPIRED' }));
    const res = await go(TOKEN);
    expect(res.headers.get('location')).toBe('http://localhost/drops/drop_123/join?invite=expired');
  });

  it('sends an unknown token to the drops list with a message', async () => {
    mockDb.drop.findUnique.mockResolvedValue(null);
    const res = await go(TOKEN);
    expect(res.headers.get('location')).toBe('http://localhost/drops?invite=invalid');
  });

  it('puts no student data in the redirect URL', async () => {
    mockDb.drop.findUnique.mockResolvedValue(dropRow());
    const location = (await go(TOKEN)).headers.get('location') ?? '';
    expect(location).not.toMatch(/student|alias|phone|email|membership|pickupCode/i);
  });
});
