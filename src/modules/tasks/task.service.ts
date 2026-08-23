import { Prisma, TaskStatus, TaskPriority } from '@prisma/client';
import { prisma } from '../../config/database';
import { emailQueue } from '../../config/queue';
import { redisConnection } from '../../config/redis';
import { NotFoundError, ForbiddenError, BadRequestError, ConflictError } from '../../utils/errors';
import { buildPaginationArgs, formatPaginatedResponse, PaginationParams } from '../../utils/pagination';
import type { CreateTaskInput, UpdateTaskInput, ListTasksQuery, BulkStatusUpdateInput } from './task.schema';

async function verifyProjectAccess(projectId: string, orgId: string) {
  const project = await prisma.project.findFirst({
    where: { id: projectId, deletedAt: null },
  });

  if (!project) {
    throw new NotFoundError('Project');
  }

  if (project.orgId !== orgId) {
    throw new ForbiddenError();
  }

  return project;
}

async function verifyTaskAccess(taskId: string, orgId: string) {
  const task = await prisma.task.findFirst({
    where: { id: taskId, deletedAt: null },
    include: { project: true },
  });

  if (!task) {
    throw new NotFoundError('Task');
  }

  if (task.project.orgId !== orgId) {
    throw new ForbiddenError();
  }

  return task;
}

export async function createTask(
  projectId: string,
  input: CreateTaskInput,
  orgId: string,
  userId: string
) {
  await verifyProjectAccess(projectId, orgId);

  return prisma.task.create({
    data: {
      title: input.title,
      description: input.description,
      status: input.status as TaskStatus | undefined,
      priority: input.priority as TaskPriority | undefined,
      dueDate: input.dueDate ? new Date(input.dueDate) : undefined,
      projectId,
      createdBy: userId,
    },
    include: {
      creator: { select: { id: true, name: true, email: true } },
    },
  });
}
export async function listTasks(
  projectId: string,
  orgId: string,
  query: ListTasksQuery
) {
  await verifyProjectAccess(projectId, orgId);

  const { cursor, limit, status, priority, assignee, due_before, due_after } = query;
  const paginationArgs = buildPaginationArgs({ cursor, limit });
  const where: Prisma.TaskWhereInput = {
    projectId,
    deletedAt: null,
  };

  if (status) {
    const statuses = status.split(',') as TaskStatus[];
    where.status = { in: statuses };
  }

  if (priority) {
    const priorities = priority.split(',') as TaskPriority[];
    where.priority = { in: priorities };
  }

  if (assignee) {
    where.assignments = {
      some: { userId: assignee },
    };
  }

  if (due_before || due_after) {
    where.dueDate = {};
    if (due_before) where.dueDate.lte = new Date(due_before);
    if (due_after) where.dueDate.gte = new Date(due_after);
  }

  const tasks = await prisma.task.findMany({
    ...paginationArgs,
    where,
    include: {
      creator: { select: { id: true, name: true, email: true } },
      assignments: {
        include: {
          assignedUser: { select: { id: true, name: true, email: true } },
        },
      },
      _count: { select: { comments: true } },
    },
  });

  return formatPaginatedResponse(tasks, limit);
}
export async function getTask(taskId: string, orgId: string) {
  const task = await prisma.task.findFirst({
    where: { id: taskId, deletedAt: null },
    include: {
      project: { select: { id: true, name: true, orgId: true } },
      creator: { select: { id: true, name: true, email: true } },
      assignments: {
        include: {
          assignedUser: { select: { id: true, name: true, email: true } },
        },
      },
      _count: { select: { comments: true } },
    },
  });

  if (!task) {
    throw new NotFoundError('Task');
  }

  if (task.project.orgId !== orgId) {
    throw new ForbiddenError();
  }

  return task;
}

export async function updateTask(
  taskId: string,
  input: UpdateTaskInput,
  orgId: string
) {
  await verifyTaskAccess(taskId, orgId);

  return prisma.task.update({
    where: { id: taskId },
    data: {
      ...input,
      dueDate: input.dueDate !== undefined
        ? (input.dueDate ? new Date(input.dueDate) : null)
        : undefined,
    },
    include: {
      creator: { select: { id: true, name: true, email: true } },
    },
  });
}

export async function deleteTask(taskId: string, orgId: string) {
  await verifyTaskAccess(taskId, orgId);

  return prisma.task.update({
    where: { id: taskId },
    data: { deletedAt: new Date() },
  });
}

export async function assignTask(
  taskId: string,
  assigneeId: string,
  orgId: string,
  assignedBy: string
) {
  const task = await verifyTaskAccess(taskId, orgId);
  const membership = await prisma.orgMember.findUnique({
    where: {
      userId_orgId: {
        userId: assigneeId,
        orgId,
      },
    },
  });

  if (!membership) {
    throw new BadRequestError(
      'User must belong to the same organization as the task',
      'ASSIGNEE_NOT_IN_ORG'
    );
  }
  const existing = await prisma.taskAssignment.findUnique({
    where: {
      taskId_userId: {
        taskId,
        userId: assigneeId,
      },
    },
  });

  if (existing) {
    throw new ConflictError('User is already assigned to this task', 'ALREADY_ASSIGNED');
  }
  const assignment = await prisma.taskAssignment.create({
    data: {
      taskId,
      userId: assigneeId,
      assignedBy,
    },
    include: {
      assignedUser: { select: { id: true, name: true, email: true } },
      task: { select: { id: true, title: true } },
    },
  });
  const dedupKey = `dedup:assign:${taskId}:${assigneeId}`;
  const isDuplicate = await redisConnection.set(dedupKey, '1', 'EX', 5, 'NX');

  let jobId: string | undefined;
  if (isDuplicate) {
    try {
      const job = await emailQueue.add(
        'task-assigned',
        {
          type: 'task_assigned',
          assigneeId,
          assigneeName: assignment.assignedUser.name,
          assigneeEmail: assignment.assignedUser.email,
          taskId,
          taskTitle: assignment.task.title,
          assignedBy,
        },
        {
          jobId: `assign-${taskId}-${assigneeId}-${Date.now()}`,
        }
      );
      jobId = job.id;
    } catch (error) {
      console.error('Failed to enqueue email notification job:', error);
    }
  }

  return { assignment, jobId };
}
export async function unassignTask(
  taskId: string,
  userId: string,
  orgId: string
) {
  await verifyTaskAccess(taskId, orgId);

  const assignment = await prisma.taskAssignment.findUnique({
    where: {
      taskId_userId: {
        taskId,
        userId,
      },
    },
  });

  if (!assignment) {
    throw new NotFoundError('Task assignment');
  }

  await prisma.taskAssignment.delete({
    where: { id: assignment.id },
  });
}
export async function bulkStatusUpdate(
  input: BulkStatusUpdateInput,
  orgId: string
) {
  const tasks = await prisma.task.findMany({
    where: {
      id: { in: input.taskIds },
      deletedAt: null,
    },
    include: { project: { select: { orgId: true } } },
  });
  const foundIds = new Set(tasks.map((t) => t.id));
  const missingIds = input.taskIds.filter((id) => !foundIds.has(id));
  if (missingIds.length > 0) {
    throw new NotFoundError('Tasks');
  }
  const crossTenant = tasks.filter((t) => t.project.orgId !== orgId);
  if (crossTenant.length > 0) {
    throw new ForbiddenError();
  }
  const result = await prisma.task.updateMany({
    where: {
      id: { in: input.taskIds },
    },
    data: {
      status: input.status as TaskStatus,
    },
  });

  return { updated: result.count };
}
export async function searchTasks(
  query: string,
  orgId: string,
  pagination: PaginationParams
) {
  const { limit, cursor } = pagination;
  const tasks = await prisma.$queryRaw<Array<any>>`
    SELECT t.*, ts_rank(to_tsvector('english', coalesce(t.title, '') || ' ' || coalesce(t.description, '')), plainto_tsquery('english', ${query})) as rank
    FROM tasks t
    JOIN projects p ON t.project_id = p.id
    WHERE p.org_id = ${orgId}
      AND t.deleted_at IS NULL
      AND to_tsvector('english', coalesce(t.title, '') || ' ' || coalesce(t.description, '')) @@ plainto_tsquery('english', ${query})
      ${cursor ? Prisma.sql`AND t.id < ${cursor}` : Prisma.empty}
    ORDER BY rank DESC, t.created_at DESC
    LIMIT ${limit + 1}
  `;

  return formatPaginatedResponse(tasks, limit);
}
