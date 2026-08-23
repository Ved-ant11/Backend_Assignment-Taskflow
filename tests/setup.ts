import { beforeAll, afterAll, beforeEach } from 'vitest';
import { prisma } from '../src/config/database';

beforeAll(async () => {
  await prisma.$connect();
});

beforeEach(async () => {
  await prisma.comment.deleteMany();
  await prisma.taskAssignment.deleteMany();
  await prisma.task.deleteMany();
  await prisma.project.deleteMany();
  await prisma.refreshToken.deleteMany();
  await prisma.orgMember.deleteMany();
  await prisma.organization.deleteMany();
  await prisma.user.deleteMany();
});

afterAll(async () => {
  await prisma.$disconnect();
});
