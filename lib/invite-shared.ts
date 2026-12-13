// Client-safe invite helpers (no Node imports): token shape check, link building,
// and the messages shown when an invite link can't be used.

export const INVITE_PATH = '/i/';

const TOKEN_RE = /^[A-Za-z0-9_-]{16,64}$/;

/** Cheap shape check so junk never reaches the database. */
export function isValidInviteTokenFormat(token: unknown): token is string {
  return typeof token === 'string' && TOKEN_RE.test(token);
}

export function inviteUrl(origin: string, token: string): string {
  return `${origin.replace(/\/$/, '')}${INVITE_PATH}${encodeURIComponent(token)}`;
}

export type InviteRejection = 'expired' | 'cancelled' | 'merged' | 'invalid';

/** Statuses an invite link refuses, mapped to the reason shown to the student. */
export function inviteRejectionFor(status: string): Exclude<InviteRejection, 'invalid'> | null {
  if (status === 'EXPIRED') return 'expired';
  if (status === 'CANCELLED') return 'cancelled';
  if (status === 'MERGED') return 'merged';
  return null;
}

export const INVITE_MESSAGES: Record<InviteRejection, string> = {
  expired: 'This drop has expired. Not enough students joined before the cutoff, so nobody was charged.',
  cancelled: 'This drop was cancelled, so it is no longer taking orders. Nobody was charged.',
  merged: 'This drop was merged into another drop for the same restaurant and time. Find it on the drops page.',
  invalid: "This invite link isn't valid. It may have been mistyped or copied incompletely.",
};

export function isInviteRejection(value: unknown): value is InviteRejection {
  return typeof value === 'string' && value in INVITE_MESSAGES;
}
