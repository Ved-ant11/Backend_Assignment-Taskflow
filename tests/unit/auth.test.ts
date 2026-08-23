import { describe, it, expect } from 'vitest';
import {
  signAccessToken,
  verifyAccessToken,
  signRefreshToken,
  verifyRefreshToken,
  hashToken,
  parseDuration,
} from '../../src/utils/jwt';

describe('Auth / JWT Logic', () => {
  describe('signAccessToken / verifyAccessToken', () => {
    it('should sign and verify a valid access token', () => {
      const payload = { userId: 'user-1', orgId: 'org-1', role: 'org_admin' };
      const token = signAccessToken(payload);

      const decoded = verifyAccessToken(token);

      expect(decoded.userId).toBe('user-1');
      expect(decoded.orgId).toBe('org-1');
      expect(decoded.role).toBe('org_admin');
    });

    it('should throw on invalid access token', () => {
      expect(() => verifyAccessToken('invalid-token')).toThrow();
    });

    it('should include exp claim in access token', () => {
      const payload = { userId: 'user-1', orgId: 'org-1', role: 'member' };
      const token = signAccessToken(payload);
      const decoded = verifyAccessToken(token);

      expect(decoded.exp).toBeDefined();
      expect(decoded.iat).toBeDefined();
    });
  });

  describe('signRefreshToken / verifyRefreshToken', () => {
    it('should sign and verify a valid refresh token', () => {
      const payload = { userId: 'user-1', tokenId: 'token-1' };
      const token = signRefreshToken(payload);

      const decoded = verifyRefreshToken(token);

      expect(decoded.userId).toBe('user-1');
      expect(decoded.tokenId).toBe('token-1');
    });
    it('should throw on invalid refresh token', () => {
      expect(() => verifyRefreshToken('invalid-token')).toThrow();
    });
    it('should not verify a refresh token with the access secret', () => {
      const payload = { userId: 'user-1', tokenId: 'token-1' };
      const refreshToken = signRefreshToken(payload);
      // Attempting to verify a refresh token as an access token should fail
      expect(() => verifyAccessToken(refreshToken)).toThrow();
    });
  });

  describe('hashToken', () => {
    it('should produce a consistent hash for the same input', () => {
      const hash1 = hashToken('my-refresh-token');
      const hash2 = hashToken('my-refresh-token');

      expect(hash1).toBe(hash2);
    });

    it('should produce different hashes for different inputs', () => {
      const hash1 = hashToken('token-a');
      const hash2 = hashToken('token-b');

      expect(hash1).not.toBe(hash2);
    });

    it('should produce a 64-char hex string (SHA-256)', () => {
      const hash = hashToken('test');
      expect(hash).toHaveLength(64);
      expect(hash).toMatch(/^[a-f0-9]{64}$/);
    });
  });

  describe('parseDuration', () => {
    it('should parse seconds', () => {
      expect(parseDuration('30s')).toBe(30000);
    });
    it('should parse minutes', () => {
      expect(parseDuration('15m')).toBe(15 * 60 * 1000);
    });
    it('should parse hours', () => {
      expect(parseDuration('2h')).toBe(2 * 60 * 60 * 1000);
    });
    it('should parse days', () => {
      expect(parseDuration('7d')).toBe(7 * 24 * 60 * 60 * 1000);
    });
    it('should throw on invalid format', () => {
      expect(() => parseDuration('abc')).toThrow();
      expect(() => parseDuration('15')).toThrow();
    });
  });
});
