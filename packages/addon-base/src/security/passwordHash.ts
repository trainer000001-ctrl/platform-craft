import crypto from 'node:crypto';
export { formatAuditScalar, isSensitiveFieldName } from '@craft/orm-engine';

const SCRYPT_N = 16384;
const SCRYPT_R = 8;
const SCRYPT_P = 1;
const KEY_LEN = 64;

/**
 * Hashes a user password with a unique 16-byte random salt using Node crypto.scryptSync.
 */
export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto
    .scryptSync(password, salt, KEY_LEN, { N: SCRYPT_N, r: SCRYPT_R, p: SCRYPT_P })
    .toString('hex');
  return `scrypt$${salt}$${derived}`;
}

/**
 * Constant-time password verification against an `scrypt$salt$hash` digest.
 */
export function verifyPassword(password: string, storedDigest: string): boolean {
  if (!storedDigest || !storedDigest.startsWith('scrypt$')) return false;
  const parts = storedDigest.split('$');
  if (parts.length !== 3) return false;
  const [, salt, hexHash] = parts;
  if (!salt || !hexHash) return false;

  const expected = Buffer.from(hexHash, 'hex');
  const actual = crypto.scryptSync(password, salt, KEY_LEN, {
    N: SCRYPT_N,
    r: SCRYPT_R,
    p: SCRYPT_P,
  });
  if (expected.length !== actual.length) return false;
  return crypto.timingSafeEqual(expected, actual);
}
