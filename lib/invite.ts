// Private invite links for drops (server side).
//
// A link looks like https://<host>/i/<inviteToken>. The token is random (144 bits),
// URL-safe, and unique per drop (enforced by @unique on Drop.inviteToken).
// It carries no student identity.

import { randomBytes } from 'crypto';

export * from './invite-shared';

/** 18 random bytes -> 24 URL-safe base64 characters (144 bits of entropy). */
export function generateInviteToken(): string {
  return randomBytes(18).toString('base64url');
}

