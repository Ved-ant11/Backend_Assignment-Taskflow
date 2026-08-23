import { describe, it, expect, beforeEach } from 'vitest';
import { request, createTestUser, createTestProject, addUserToOrg } from '../helpers';

describe('Project CRUD Integration', () => {
  let accessToken: string;
  let orgId: string;
  let userId: string;

  beforeEach(async () => {
    const testUser = await createTestUser();
    accessToken = testUser.accessToken;
    orgId = testUser.org.id;
    userId = testUser.user.id;
  });

  describe('POST /projects', () => {
    it('should create a project', async () => {
      const res = await request
        .post('/projects')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ name: 'New Project', description: 'Project description' });

      expect(res.status).toBe(201);
      expect(res.body.data.name).toBe('New Project');
      expect(res.body.data.orgId).toBe(orgId);
    });
  });

  describe('GET /projects', () => {
    it('should list projects', async () => {
      await createTestProject(orgId, userId, { name: 'Project 1' });
      await createTestProject(orgId, userId, { name: 'Project 2' });

      const res = await request
        .get('/projects')
        .set('Authorization', `Bearer ${accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data).toHaveLength(2);
    });
  });

  describe('GET /projects/:id/dashboard', () => {
    it('should return task counts by status', async () => {
      const project = await createTestProject(orgId, userId);
      const { prisma } = await import('../../src/config/database');
      await prisma.task.createMany({
        data: [
          { title: 'Task 1', status: 'todo', projectId: project.id, createdBy: userId },
          { title: 'Task 2', status: 'todo', projectId: project.id, createdBy: userId },
          { title: 'Task 3', status: 'in_progress', projectId: project.id, createdBy: userId },
          { title: 'Task 4', status: 'done', projectId: project.id, createdBy: userId },
        ],
      });

      const res = await request
        .get(`/projects/${project.id}/dashboard`)
        .set('Authorization', `Bearer ${accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.taskCounts.todo).toBe(2);
      expect(res.body.data.taskCounts.in_progress).toBe(1);
      expect(res.body.data.taskCounts.done).toBe(1);
      expect(res.body.data.taskCounts.review).toBe(0);
      expect(res.body.data.taskCounts.total).toBe(4);
    });
  });

  describe('DELETE /projects/:id', () => {
    it('should allow org_admin to delete projects', async () => {
      const project = await createTestProject(orgId, userId);

      const res = await request
        .delete(`/projects/${project.id}`)
        .set('Authorization', `Bearer ${accessToken}`);

      expect(res.status).toBe(200);
    });

    it('should deny members from deleting projects', async () => {
      const project = await createTestProject(orgId, userId);

      // add user
      const member = await addUserToOrg(orgId, { role: 'member' });

      const res = await request
        .delete(`/projects/${project.id}`)
        .set('Authorization', `Bearer ${member.accessToken}`);

      expect(res.status).toBe(403);
    });
  });
});
