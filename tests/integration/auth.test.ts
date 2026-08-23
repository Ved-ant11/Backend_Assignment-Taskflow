import { describe, it, expect } from 'vitest';
import { request } from '../helpers';

describe('Auth Integration', () => {
  describe('POST /auth/register', () => {
    it('should register a new user and return tokens', async () => {
      const res = await request
        .post('/auth/register')
        .send({
          email: 'newuser@test.com',
          password: 'securePassword123',
          name: 'New User',
          organizationName: 'New Org',
        });

      expect(res.status).toBe(201);
      expect(res.body.user).toBeDefined();
      expect(res.body.user.email).toBe('newuser@test.com');
      expect(res.body.organization).toBeDefined();
      expect(res.body.accessToken).toBeDefined();
      expect(res.body.refreshToken).toBeDefined();
      expect(res.body.user.passwordHash).toBeUndefined();
      expect(res.body.user.password).toBeUndefined();
    });

    it('should reject duplicate email', async () => {
      await request.post('/auth/register').send({
        email: 'duplicate@test.com',
        password: 'securePassword123',
        name: 'First User',
        organizationName: 'First Org',
      });
      const res = await request.post('/auth/register').send({
        email: 'duplicate@test.com',
        password: 'securePassword123',
        name: 'Second User',
        organizationName: 'Second Org',
      });

      expect(res.status).toBe(409);
      expect(res.body.code).toBe('EMAIL_EXISTS');
    });

    it('should validate required fields', async () => {
      const res = await request.post('/auth/register').send({});

      expect(res.status).toBe(400);
      expect(res.body.code).toBe('VALIDATION_ERROR');
    });

    it('should reject passwords shorter than 8 characters', async () => {
      const res = await request.post('/auth/register').send({
        email: 'short@test.com',
        password: 'short',
        name: 'User',
        organizationName: 'Org',
      });

      expect(res.status).toBe(400);
      expect(res.body.code).toBe('VALIDATION_ERROR');
    });
  });

  describe('POST /auth/login', () => {
    it('should login with valid credentials', async () => {
      await request.post('/auth/register').send({
        email: 'login@test.com',
        password: 'securePassword123',
        name: 'Login User',
        organizationName: 'Login Org',
      });
      const res = await request.post('/auth/login').send({
        email: 'login@test.com',
        password: 'securePassword123',
      });

      expect(res.status).toBe(200);
      expect(res.body.accessToken).toBeDefined();
      expect(res.body.refreshToken).toBeDefined();
      expect(res.body.user.email).toBe('login@test.com');
    });

    it('should reject invalid password', async () => {
      await request.post('/auth/register').send({
        email: 'wrongpass@test.com',
        password: 'correctPassword123',
        name: 'User',
        organizationName: 'Org',
      });

      const res = await request.post('/auth/login').send({
        email: 'wrongpass@test.com',
        password: 'wrongPassword',
      });

      expect(res.status).toBe(401);
      expect(res.body.error).toBe('Invalid email or password');
    });

    it('should reject non-existent email', async () => {
      const res = await request.post('/auth/login').send({
        email: 'nonexistent@test.com',
        password: 'somePassword123',
      });

      expect(res.status).toBe(401);
      expect(res.body.error).toBe('Invalid email or password');
    });
  });

  describe('POST /auth/refresh', () => {
    it('should issue new token pair with valid refresh token', async () => {
      const registerRes = await request.post('/auth/register').send({
        email: 'refresh@test.com',
        password: 'securePassword123',
        name: 'Refresh User',
        organizationName: 'Refresh Org',
      });

      const res = await request.post('/auth/refresh').send({
        refreshToken: registerRes.body.refreshToken,
      });

      expect(res.status).toBe(200);
      expect(res.body.accessToken).toBeDefined();
      expect(res.body.refreshToken).toBeDefined();
      expect(res.body.refreshToken).not.toBe(registerRes.body.refreshToken);
    });

    it('should reject an already-used refresh token (rotation)', async () => {
      const registerRes = await request.post('/auth/register').send({
        email: 'rotation@test.com',
        password: 'securePassword123',
        name: 'Rotation User',
        organizationName: 'Rotation Org',
      });

      const oldRefreshToken = registerRes.body.refreshToken;
      await request.post('/auth/refresh').send({ refreshToken: oldRefreshToken });
      const res = await request.post('/auth/refresh').send({
        refreshToken: oldRefreshToken,
      });

      expect(res.status).toBe(401);
    });
  });

  describe('POST /auth/logout', () => {
    it('should revoke refresh token on logout', async () => {
      const registerRes = await request.post('/auth/register').send({
        email: 'logout@test.com',
        password: 'securePassword123',
        name: 'Logout User',
        organizationName: 'Logout Org',
      });

      // logout
      const logoutRes = await request.post('/auth/logout').send({
        refreshToken: registerRes.body.refreshToken,
      });
      expect(logoutRes.status).toBe(200);

      // try to use the revoked refresh token
      const refreshRes = await request.post('/auth/refresh').send({
        refreshToken: registerRes.body.refreshToken,
      });
      expect(refreshRes.status).toBe(401);
    });
  });

  describe('Protected routes', () => {
    it('should reject requests without auth token', async () => {
      const res = await request.get('/projects');
      expect(res.status).toBe(401);
    });

    it('should reject requests with invalid auth token', async () => {
      const res = await request
        .get('/projects')
        .set('Authorization', 'Bearer invalid-token');
      expect(res.status).toBe(401);
    });

    it('should accept requests with valid auth token', async () => {
      const registerRes = await request.post('/auth/register').send({
        email: 'protected@test.com',
        password: 'securePassword123',
        name: 'Protected User',
        organizationName: 'Protected Org',
      });

      const res = await request
        .get('/projects')
        .set('Authorization', `Bearer ${registerRes.body.accessToken}`);

      expect(res.status).toBe(200);
    });
  });
});
