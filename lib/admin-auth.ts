// Server-side check for admin/demo-only endpoints.
//
// The caller sends the demo passcode in the `x-demo-passcode` header. The expected value
// is DEMO_PASSCODE from the server environment. It is never sent to, or bundled into,
// client code: the admin types it into the Demo Tools drawer.
//
// Use it at the top of any route a student must not be able to call (demo tools,
// process-expired, substitute-item, restaurant availability):
//   const denied = requireDemoPasscode(request); if (denied) return denied;

import { NextResponse } from 'next/server';
import { timingSafeEqual } from 'crypto';

export const DEMO_PASSCODE_HEADER = 'x-demo-passcode';

function safeEqual(a: string, b: string): boolean {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  if (ab.length !== bb.length) return false;
  return timingSafeEqual(ab, bb);
}

/** Returns a 401/503 response if the request is not authorised, or null if it is. */
export function requireDemoPasscode(request: Pick<Request, 'headers'>): NextResponse | null {
  const expected = process.env.DEMO_PASSCODE;
  if (!expected) {
    // Fail closed: with no passcode configured, admin tools stay locked.
    return NextResponse.json(
      { success: false, error: 'Admin tools are locked: DEMO_PASSCODE is not set on the server.' },
      { status: 503 }
    );
  }

  const given = request.headers.get(DEMO_PASSCODE_HEADER) ?? '';
  if (!given || !safeEqual(given, expected)) {
    return NextResponse.json(
      { success: false, error: 'Unauthorised: a valid demo passcode is required.' },
      { status: 401 }
    );
  }
  return null;
}
