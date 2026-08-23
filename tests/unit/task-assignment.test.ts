

import { describe, it, expect, beforeEach } from 'vitest';
import { prisma } from '../../src/config/database';
import bcrypt from 'bcrypt';
import * as taskService from '../../src/modules/tasks/task.service';

describe('Task Assignment Validation', () => {
  let org1Id: string;
  let org2Id: string;
  let user1Id: string;
  let user2Id: string; // Same org as user1
  let user3Id: string; 
  let projectId: string;
  let taskId: string;

  beforeEach(async () => {
    const passwordHash = await bcrypt.hash('password123', 12);

    // Create two orgs
    const org1 = await prisma.organization.create({
      data: { name: 'Org 1', slug: 'org-1' },
    });
    const org2 = await prisma.organization.create({
      data: { name: 'Org 2', slug: 'org-2' },
    });
    org1Id = org1.id;
    org2Id = org2.id;

    // Create users
    const user1 = await prisma.user.create({
      data: { email: 'user1@test.com', passwordHash, name: 'User 1' },
    });
    const user2 = await prisma.user.create({
      data: { email: 'user2@test.com', passwordHash, name: 'User 2' },
    });
    const user3 = await prisma.user.create({
      data: { email: 'user3@test.com', passwordHash, name: 'User 3' },
    });
    user1Id = user1.id;
    user2Id = user2.id;
    user3Id = user3.id;

    // members
    await prisma.orgMember.createMany({
      data: [
        { userId: user1Id, orgId: org1Id, role: 'org_admin' },
        { userId: user2Id, orgId: org1Id, role: 'member' },
        { userId: user3Id, orgId: org2Id, role: 'org_admin' },
      ],
    });

    // test project in org1
    const project = await prisma.project.create({
      data: { name: 'Test Project', orgId: org1Id, createdBy: user1Id },
    });
    projectId = project.id;

    const task = await prisma.task.create({
      data: {
        title: 'Test Task',
        projectId: project.id,
        createdBy: user1Id,
      },
    });
    taskId = task.id;
  });

  it('should successfully assign a user from the same org', async () => {
    const result = await taskService.assignTask(taskId, user2Id, org1Id, user1Id);

    expect(result.assignment).toBeDefined();
    expect(result.assignment.userId).toBe(user2Id);
    expect(result.assignment.taskId).toBe(taskId);
  });

  it('should reject assignment of a user from a different org', async () => {
    await expect(
      taskService.assignTask(taskId, user3Id, org1Id, user1Id)
    ).rejects.toThrow('User must belong to the same organization');
  });

  it('should reject duplicate assignment', async () => {
    // first assignment succeeds
    await taskService.assignTask(taskId, user2Id, org1Id, user1Id);

    // second assignment of same user should fail
    await expect(
      taskService.assignTask(taskId, user2Id, org1Id, user1Id)
    ).rejects.toThrow('already assigned');
  });

  it('should reject assignment to a task from a different org', async () => {
    // user3 from org2 tries to assign to org1's task
    await expect(
      taskService.assignTask(taskId, user3Id, org2Id, user3Id)
    ).rejects.toThrow(); 
  });
});
