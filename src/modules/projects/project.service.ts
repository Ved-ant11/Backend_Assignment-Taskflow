
import { prisma } from '../../config/database';
import { NotFoundError, ForbiddenError } from '../../utils/errors';
import { buildPaginationArgs, formatPaginatedResponse, PaginationParams } from '../../utils/pagination';
import type { CreateProjectInput, UpdateProjectInput } from './project.schema';

export async function createProject(
  input: CreateProjectInput,
  orgId: string,
  userId: string
) {
  return prisma.project.create({
    data: {
      name: input.name,
      description: input.description,
      orgId,
      createdBy: userId,
    },
  });
}

export async function listProjects(orgId: string, pagination: PaginationParams) {
  const paginationArgs = buildPaginationArgs(pagination);

  const projects = await prisma.project.findMany({
    ...paginationArgs,
    where: {
      orgId,
      deletedAt: null, // Exclude soft-deleted projects
    },
    include: {
      _count: {
        select: { tasks: { where: { deletedAt: null } } },
      },
    },
  });

  return formatPaginatedResponse(projects, pagination.limit);
}

export async function getProject(projectId: string, orgId: string) {
  const project = await prisma.project.findFirst({
    where: {
      id: projectId,
      deletedAt: null,
    },
    include: {
      creator: {
        select: { id: true, email: true, name: true },
      },
      _count: {
        select: { tasks: { where: { deletedAt: null } } },
      },
    },
  });

  if (!project) {
    throw new NotFoundError('Project');
  }
  if (project.orgId !== orgId) {
    throw new ForbiddenError();
  }

  return project;
}

export async function updateProject(
  projectId: string,
  input: UpdateProjectInput,
  orgId: string
) {
  await getProject(projectId, orgId);

  return prisma.project.update({
    where: { id: projectId },
    data: input,
  });
}

export async function deleteProject(projectId: string, orgId: string) {
  await getProject(projectId, orgId);

  return prisma.project.update({
    where: { id: projectId },
    data: { deletedAt: new Date() },
  });
}

export async function getProjectDashboard(projectId: string, orgId: string) {
  const project = await getProject(projectId, orgId);

  const statusCounts = await prisma.task.groupBy({
    by: ['status'],
    where: {
      projectId,
      deletedAt: null,
    },
    _count: {
      _all: true,
    },
  });
  const dashboard = {
    projectId: project.id,
    projectName: project.name,
    taskCounts: {
      todo: 0,
      in_progress: 0,
      review: 0,
      done: 0,
      total: 0,
    },
  };

  for (const group of statusCounts) {
    dashboard.taskCounts[group.status] = group._count._all;
    dashboard.taskCounts.total += group._count._all;
  }

  return dashboard;
}
