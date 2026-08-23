import { prisma } from '../src/config/database';
import bcrypt from 'bcrypt';
import { OrgRole } from '@prisma/client';
import supertest from 'supertest';
import { app } from '../src/app';

export const request = supertest(app);

const DEFAULT_PASSWORD = 'testPassword123';
export async function createTestUser(overrides: {
  email?: string;
  name?: string;
  orgName?: string;
  role?: OrgRole;
} = {}) {
  const email = overrides.email || `test-${Date.now()}@example.com`;
  const name = overrides.name || 'Test User';
  const orgName = overrides.orgName || 'Test Org';
  const role = overrides.role || OrgRole.org_admin;

  const passwordHash = await bcrypt.hash(DEFAULT_PASSWORD, 12);

  const user = await prisma.user.create({
    data: { email, passwordHash, name },
  });

  const org = await prisma.organization.create({
    data: {
      name: orgName,
      slug: `test-org-${Date.now()}`,
    },
  });

  await prisma.orgMember.create({
    data: {
      userId: user.id,
      orgId: org.id,
      role,
    },
  });

  // Login to get tokens
  const loginRes = await request
    .post('/auth/login')
    .send({ email, password: DEFAULT_PASSWORD });

  return {
    user,
    org,
    accessToken: loginRes.body.accessToken as string,
    refreshToken: loginRes.body.refreshToken as string,
  };
}
export async function addUserToOrg(orgId: string, overrides: {
  email?: string;
  name?: string;
  role?: OrgRole;
} = {}) {
  const email = overrides.email || `member-${Date.now()}@example.com`;
  const name = overrides.name || 'Team Member';
  const role = overrides.role || OrgRole.member;

  const passwordHash = await bcrypt.hash(DEFAULT_PASSWORD, 12);

  const user = await prisma.user.create({
    data: { email, passwordHash, name },
  });

  await prisma.orgMember.create({
    data: {
      userId: user.id,
      orgId,
      role,
    },
  });

  const loginRes = await request
    .post('/auth/login')
    .send({ email, password: DEFAULT_PASSWORD });

  return {
    user,
    accessToken: loginRes.body.accessToken as string,
    refreshToken: loginRes.body.refreshToken as string,
  };
}

export async function createTestProject(
  orgId: string,
  userId: string,
  overrides: { name?: string; description?: string } = {}
) {
  return prisma.project.create({
    data: {
      name: overrides.name || 'Test Project',
      description: overrides.description || 'A test project',
      orgId,
      createdBy: userId,
    },
  });
}
// task creation
export async function createTestTask(
  projectId: string,
  userId: string,
  overrides: {
    title?: string;
    status?: any;
    priority?: any;
    dueDate?: Date;
  } = {}
) {
  return prisma.task.create({
    data: {
      title: overrides.title || 'Test Task',
      description: 'A test task',
      status: overrides.status || 'todo',
      priority: overrides.priority || 'medium',
      projectId,
      createdBy: userId,
      dueDate: overrides.dueDate,
    },
  });
}
