/**
 * @jest-environment node
 */
import { NextRequest } from 'next/server';
import { readFileSync } from 'fs';
import { join } from 'path';

const mockDb = {
  drop: { findMany: jest.fn(), findUnique: jest.fn(), updateMany: jest.fn() },
  event: { create: jest.fn() },
  membership: { findMany: jest.fn() },
  menuItem: { update: jest.fn() },
  orderItem: { findMany: jest.fn() },
};
jest.mock('@/lib/db', () => ({
  __esModule: true,
  get prisma() { return mockDb; },
  get default() { return mockDb; },
}));

import { POST as processExpired, GET as processExpiredGet } from '@/app/api/drops/process-expired/route';
import { POST as setAvailability } from '@/app/api/restaurant/items/[itemId]/availability/route';

const PASS = 'test-passcode-123';
const ORIGINAL = { pass: process.env.DEMO_PASSCODE, mode: process.env.DEMO_MODE };

beforeEach(() => {
  jest.clearAllMocks();
  process.env.DEMO_PASSCODE = PASS;
  process.env.DEMO_MODE = 'true';
  mockDb.drop.findMany.mockResolvedValue([]);
});
afterAll(() => {
  process.env.DEMO_PASSCODE = ORIGINAL.pass;
  process.env.DEMO_MODE = ORIGINAL.mode;
});

const req = (url: string, headers: Record<string, string> = {}, body?: unknown, method = 'POST') =>
  new NextRequest(url, {
    method,
    headers: { 'content-type': 'application/json', ...headers },
    body: body === undefined ? undefined : JSON.stringify(body),
  });

describe('POST /api/drops/process-expired', () => {
  it('rejects a student without the passcode and expires nothing', async () => {
    const res = await processExpired(req('http://localhost/api/drops/process-expired'));
    expect(res.status).toBe(401);
    expect(mockDb.drop.findMany).not.toHaveBeenCalled();
  });

  it('rejects the GET trigger without the passcode too', async () => {
    const res = await processExpiredGet(req('http://localhost/api/drops/process-expired', {}, undefined, 'GET'));
    expect(res.status).toBe(401);
  });

  it('runs for an admin with the passcode', async () => {
    const res = await processExpired(req('http://localhost/api/drops/process-expired', { 'x-demo-passcode': PASS }));
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ success: true, checked: 0, expired: 0 });
  });
});

describe('POST /api/restaurant/items/[itemId]/availability', () => {
  const call = (headers: Record<string, string> = {}) =>
    setAvailability(
      req('http://localhost/api/restaurant/items/i1/availability', headers, { available: false, restaurantId: 'r1' }),
      { params: Promise.resolve({ itemId: 'i1' }) }
    );

  it('rejects a student without the passcode and changes nothing', async () => {
    const res = await call();
    expect(res.status).toBe(401);
    expect(mockDb.menuItem.update).not.toHaveBeenCalled();
  });

  it('rejects a wrong passcode', async () => {
    expect((await call({ 'x-demo-passcode': 'guess' })).status).toBe(401);
  });
});

describe('substitute-item stays safe without a passcode', () => {
  // Students use substitute-item on their own orders, so it is guarded by the membership id,
  // which must therefore never appear in public drop data.
  it.each(['app/api/drops/[id]/route.ts', 'app/drops/[id]/page.tsx'])('%s does not select membership ids', (file) => {
    const src = readFileSync(join(__dirname, '..', file), 'utf8');
    const block = src.slice(src.indexOf('memberships: {'), src.indexOf('memberships: {') + 400);
    expect(block).toMatch(/studentAlias: true/);
    expect(block).not.toMatch(/\bid: true/);
  });
});
