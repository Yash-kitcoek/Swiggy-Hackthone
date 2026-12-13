/**
 * @jest-environment node
 */
import { readFileSync } from 'fs';
import { join } from 'path';
import {
  generateInviteToken,
  isValidInviteTokenFormat,
  inviteUrl,
  inviteRejectionFor,
  INVITE_MESSAGES,
} from '@/lib/invite';

describe('Invite token', () => {
  it('is at least 16 characters and URL-safe', () => {
    for (let i = 0; i < 200; i++) {
      const t = generateInviteToken();
      expect(t.length).toBeGreaterThanOrEqual(16);
      expect(t).toMatch(/^[A-Za-z0-9_-]+$/);
      expect(isValidInviteTokenFormat(t)).toBe(true);
    }
  });

  it('carries at least 128 bits of randomness', () => {
    // 24 base64url chars = 144 bits
    const t = generateInviteToken();
    expect(Buffer.from(t, 'base64url').length * 8).toBeGreaterThanOrEqual(128);
  });

  it('does not repeat across 10,000 generations', () => {
    const seen = new Set<string>();
    for (let i = 0; i < 10_000; i++) seen.add(generateInviteToken());
    expect(seen.size).toBe(10_000);
  });

  it('is not sequential or predictable from the previous token', () => {
    const a = generateInviteToken();
    const b = generateInviteToken();
    let shared = 0;
    for (let i = 0; i < Math.min(a.length, b.length); i++) if (a[i] === b[i]) shared++;
    // Two random tokens share about 1 in 64 positions by chance; sequential ids would share most.
    expect(shared).toBeLessThan(8);
  });

  it('is unique in the database schema', () => {
    const schema = readFileSync(join(__dirname, '..', 'prisma', 'schema.prisma'), 'utf8');
    expect(schema).toMatch(/inviteToken\s+String\s+@unique/);
    const migration = readFileSync(
      join(__dirname, '..', 'prisma', 'migrations', '20261208120000_add_drop_invite_token', 'migration.sql'),
      'utf8'
    );
    expect(migration).toMatch(/CREATE UNIQUE INDEX "Drop_inviteToken_key"/);
  });

  it('rejects malformed tokens before they reach the database', () => {
    for (const bad of ['', 'short', 'a'.repeat(15), 'has space in it 1234', '../../etc/passwd1234', 'a'.repeat(65), null, 42]) {
      expect(isValidInviteTokenFormat(bad)).toBe(false);
    }
  });

  it('builds a link with no student data in it', () => {
    const url = inviteUrl('https://example.com/', 'AbCdEfGhIjKlMnOpQrStUvWx');
    expect(url).toBe('https://example.com/i/AbCdEfGhIjKlMnOpQrStUvWx');
    expect(url).not.toMatch(/student|name|phone|email|@|membership/i);
  });

  it('maps terminal statuses to clear rejection messages', () => {
    expect(inviteRejectionFor('EXPIRED')).toBe('expired');
    expect(inviteRejectionFor('CANCELLED')).toBe('cancelled');
    expect(inviteRejectionFor('MERGED')).toBe('merged');
    expect(inviteRejectionFor('OPEN')).toBeNull();
    expect(inviteRejectionFor('THRESHOLD_REACHED')).toBeNull();
    expect(INVITE_MESSAGES.expired).toMatch(/expired/i);
  });
});
