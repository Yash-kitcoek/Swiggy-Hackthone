/**
 * @jest-environment node
 */
import { NextRequest } from 'next/server';

const mockDb = {
  drop: { findMany: jest.fn(), findUnique: jest.fn(), updateMany: jest.fn() },
  event: { create: jest.fn() },
};
jest.mock('@/lib/db', () => ({
  __esModule: true,
  get prisma() { return mockDb; },
  get default() { return mockDb; },
}));

import { POST } from '@/app/api/admin/demo-tools/route';
import { requireDemoPasscode } from '@/lib/admin-auth';

const ORIGINAL = process.env.DEMO_PASSCODE;
const PASS = 'test-passcode-123';

function req(headers: Record<string, string> = {}, action = 'process-expired') {
  return new NextRequest('http://localhost/api/admin/demo-tools', {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...headers },
    body: JSON.stringify({ action }),
  });
}

beforeEach(() => {
  jest.clearAllMocks();
  process.env.DEMO_PASSCODE = PASS;
  mockDb.drop.findMany.mockResolvedValue([]);
});
afterAll(() => {
  process.env.DEMO_PASSCODE = ORIGINAL;
});

describe('Admin endpoints are protected', () => {
  it('rejects a student with no passcode (401) and runs nothing', async () => {
    const res = await POST(req());
    expect(res.status).toBe(401);
    expect(mockDb.drop.findMany).not.toHaveBeenCalled();
  });

  it('rejects a wrong passcode (401)', async () => {
    const res = await POST(req({ 'x-demo-passcode': 'guess' }));
    expect(res.status).toBe(401);
    expect(mockDb.drop.findMany).not.toHaveBeenCalled();
  });

  it('protects destructive actions such as reset-db too', async () => {
    const res = await POST(req({}, 'reset-db'));
    expect(res.status).toBe(401);
  });

  it('stays locked when DEMO_PASSCODE is not configured (503)', async () => {
    delete process.env.DEMO_PASSCODE;
    const res = await POST(req({ 'x-demo-passcode': PASS }));
    expect(res.status).toBe(503);
  });

  it('allows the admin with the right passcode to process expired drops', async () => {
    const res = await POST(req({ 'x-demo-passcode': PASS }));
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ checked: 0, expired: 0, confirmed: 0 });
    expect(mockDb.drop.findMany).toHaveBeenCalled();
  });

  it('never echoes the passcode in its error', async () => {
    const res = requireDemoPasscode({ headers: new Headers({ 'x-demo-passcode': 'nope' }) });
    const text = JSON.stringify(await res!.json());
    expect(text).not.toContain(PASS);
  });
});
