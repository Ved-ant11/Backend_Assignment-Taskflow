import { describe, it, expect, beforeEach } from 'vitest';
import {
  request,
  createTestUser,
  createTestProject,
  createTestTask,
} from '../helpers';

describe('Cross-Tenant Access Prevention', () => {
  let orgAUser: Awaited<ReturnType<typeof createTestUser>>;
  let orgBUser: Awaited<ReturnType<typeof createTestUser>>;
  let orgAProjectId: string;
  let orgATaskId: string;

  beforeEach(async () => {
    orgAUser = await createTestUser({
      email: 'orgA@test.com',
      orgName: 'Organization A',
    });

    orgBUser = await createTestUser({
      email: 'orgB@test.com',
      orgName: 'Organization B',
    });

    // Create project and task in Org A
    const project = await createTestProject(orgAUser.org.id, orgAUser.user.id, {
      name: 'Org A Secret Project',
    });
    orgAProjectId = project.id;

    const task = await createTestTask(orgAProjectId, orgAUser.user.id, {
      title: 'Org A Confidential Task',
    });
    orgATaskId = task.id;
  });

  describe('Project isolation', () => {
    it('should return 403 when Org B user tries to access Org A project', async () => {
      const res = await request
        .get(`/projects/${orgAProjectId}`)
        .set('Authorization', `Bearer ${orgBUser.accessToken}`);

      expect(res.status).toBe(403);
      expect(res.body.error).toBe('Access denied');
      expect(res.body.data).toBeUndefined();
    });

    it('should not list Org A projects for Org B user', async () => {
      const res = await request
        .get('/projects')
        .set('Authorization', `Bearer ${orgBUser.accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data).toHaveLength(0);
    });

    it('should return 403 when Org B user tries to update Org A project', async () => {
      const res = await request
        .patch(`/projects/${orgAProjectId}`)
        .set('Authorization', `Bearer ${orgBUser.accessToken}`)
        .send({ name: 'Hacked Project Name' });

      expect(res.status).toBe(403);
    });

    it('should return 403 when Org B user tries to delete Org A project', async () => {
      const res = await request
        .delete(`/projects/${orgAProjectId}`)
        .set('Authorization', `Bearer ${orgBUser.accessToken}`);

      expect(res.status).toBe(403);
    });
  });

  describe('Task isolation', () => {
    it('should return 403 when Org B user tries to access Org A task', async () => {
      const res = await request
        .get(`/tasks/${orgATaskId}`)
        .set('Authorization', `Bearer ${orgBUser.accessToken}`);

      expect(res.status).toBe(403);
      expect(res.body.error).toBe('Access denied');
    });

    it('should return 403 when Org B user tries to update Org A task', async () => {
      const res = await request
        .patch(`/tasks/${orgATaskId}`)
        .set('Authorization', `Bearer ${orgBUser.accessToken}`)
        .send({ status: 'done' });

      expect(res.status).toBe(403);
    });

    it('should not allow Org B user to create tasks in Org A project', async () => {
      const res = await request
        .post(`/projects/${orgAProjectId}/tasks`)
        .set('Authorization', `Bearer ${orgBUser.accessToken}`)
        .send({ title: 'Injected Task' });

      expect(res.status).toBe(403);
    });

    it('should not allow Org B user to assign themselves to Org A task', async () => {
      const res = await request
        .post(`/tasks/${orgATaskId}/assign`)
        .set('Authorization', `Bearer ${orgBUser.accessToken}`)
        .send({ userId: orgBUser.user.id });

      expect(res.status).toBe(403);
    });
  });

  describe('Dashboard isolation', () => {
    it('should return 403 when Org B user accesses Org A project dashboard', async () => {
      const res = await request
        .get(`/projects/${orgAProjectId}/dashboard`)
        .set('Authorization', `Bearer ${orgBUser.accessToken}`);
      expect(res.status).toBe(403);
    });
  });
});
