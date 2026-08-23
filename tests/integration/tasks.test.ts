import { describe, it, expect, beforeEach } from 'vitest';
import { request, createTestUser, createTestProject, createTestTask } from '../helpers';
import { emailQueue } from '../../src/config/queue';

describe('Task CRUD Integration', () => {
  let accessToken: string;
  let orgId: string;
  let userId: string;
  let projectId: string;

  beforeEach(async () => {
    const testUser = await createTestUser();
    accessToken = testUser.accessToken;
    orgId = testUser.org.id;
    userId = testUser.user.id;

    const project = await createTestProject(orgId, userId);
    projectId = project.id;
  });

  describe('POST /projects/:projectId/tasks', () => {
    it('should create a task', async () => {
      const res = await request
        .post(`/projects/${projectId}/tasks`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          title: 'New Task',
          description: 'Task description',
          priority: 'high',
        });

      expect(res.status).toBe(201);
      expect(res.body.data.title).toBe('New Task');
      expect(res.body.data.priority).toBe('high');
      expect(res.body.data.status).toBe('todo'); // Default
    });

    it('should validate required fields', async () => {
      const res = await request
        .post(`/projects/${projectId}/tasks`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({});

      expect(res.status).toBe(400);
      expect(res.body.code).toBe('VALIDATION_ERROR');
    });
  });

  describe('GET /projects/:projectId/tasks', () => {
    it('should list tasks with pagination', async () => {
      // create multiple tasks
      await createTestTask(projectId, userId, { title: 'Task 1' });
      await createTestTask(projectId, userId, { title: 'Task 2' });
      await createTestTask(projectId, userId, { title: 'Task 3' });

      const res = await request
        .get(`/projects/${projectId}/tasks?limit=2`)
        .set('Authorization', `Bearer ${accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data).toHaveLength(2);
      expect(res.body.next_cursor).toBeDefined();
    });

    it('should filter tasks by status', async () => {
      await createTestTask(projectId, userId, { title: 'Todo Task', status: 'todo' });
      await createTestTask(projectId, userId, { title: 'Done Task', status: 'done' });

      const res = await request
        .get(`/projects/${projectId}/tasks?status=todo`)
        .set('Authorization', `Bearer ${accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data).toHaveLength(1);
      expect(res.body.data[0].title).toBe('Todo Task');
    });

    it('should filter tasks by priority', async () => {
      await createTestTask(projectId, userId, { title: 'Urgent', priority: 'urgent' });
      await createTestTask(projectId, userId, { title: 'Low', priority: 'low' });

      const res = await request
        .get(`/projects/${projectId}/tasks?priority=urgent`)
        .set('Authorization', `Bearer ${accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data).toHaveLength(1);
      expect(res.body.data[0].title).toBe('Urgent');
    });
  });

  describe('GET /tasks/:id', () => {
    it('should get task details', async () => {
      const task = await createTestTask(projectId, userId, { title: 'Detail Task' });

      const res = await request
        .get(`/tasks/${task.id}`)
        .set('Authorization', `Bearer ${accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.title).toBe('Detail Task');
      expect(res.body.data.project).toBeDefined();
    });

    it('should return 404 for non-existent task', async () => {
      const res = await request
        .get('/tasks/00000000-0000-0000-0000-000000000000')
        .set('Authorization', `Bearer ${accessToken}`);

      expect(res.status).toBe(404);
      expect(res.body.code).toBe('TASK_NOT_FOUND');
    });
  });

  describe('PATCH /tasks/:id', () => {
    it('should update a task', async () => {
      const task = await createTestTask(projectId, userId);

      const res = await request
        .patch(`/tasks/${task.id}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ status: 'in_progress', priority: 'urgent' });

      expect(res.status).toBe(200);
      expect(res.body.data.status).toBe('in_progress');
      expect(res.body.data.priority).toBe('urgent');
    });
  });

  describe('DELETE /tasks/:id', () => {
    it('should soft-delete a task', async () => {
      const task = await createTestTask(projectId, userId);

      const deleteRes = await request
        .delete(`/tasks/${task.id}`)
        .set('Authorization', `Bearer ${accessToken}`);

      expect(deleteRes.status).toBe(200);

      // task should not appear in list queries
      const listRes = await request
        .get(`/projects/${projectId}/tasks`)
        .set('Authorization', `Bearer ${accessToken}`);

      expect(listRes.body.data).toHaveLength(0);
    });
  });

  describe('POST /tasks/:id/assign', () => {
    it('should assign a user to a task', async () => {
      const task = await createTestTask(projectId, userId);

      const res = await request
        .post(`/tasks/${task.id}/assign`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ userId });

      expect(res.status).toBe(201);
      expect(res.body.data).toBeDefined();
      expect(res.body.message).toContain('Email notification queued');

      // Verify the background job was enqueued in BullMQ
      const jobs = await emailQueue.getJobs(['waiting', 'active', 'delayed']);
      const emailJob = jobs.find((j) => j.data.taskId === task.id && j.data.assigneeId === userId);
      expect(emailJob).toBeDefined();
      expect(emailJob?.name).toBe('task-assigned');
    });
  });

  describe('DELETE /tasks/:id/assign/:userId', () => {
    it('should unassign a user from a task', async () => {
      const task = await createTestTask(projectId, userId);

      // first assign
      await request
        .post(`/tasks/${task.id}/assign`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ userId });

      // then unassign
      const res = await request
        .delete(`/tasks/${task.id}/assign/${userId}`)
        .set('Authorization', `Bearer ${accessToken}`);

      expect(res.status).toBe(200);
    });
  });
});
