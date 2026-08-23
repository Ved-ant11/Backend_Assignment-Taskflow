
import { prisma } from '../../config/database';
import { NotFoundError, ForbiddenError } from '../../utils/errors';
import { buildPaginationArgs, formatPaginatedResponse, PaginationParams } from '../../utils/pagination';
import type { CreateCommentInput, UpdateCommentInput } from './comment.schema';

async function verifyTaskOrgAccess(taskId: string, orgId: string) {
  const task = await prisma.task.findFirst({
    where: { id: taskId, deletedAt: null },
    include: { project: { select: { orgId: true } } },
  });

  if (!task) {
    throw new NotFoundError('Task');
  }

  if (task.project.orgId !== orgId) {
    throw new ForbiddenError();
  }

  return task;
}

export async function createComment(
  taskId: string,
  input: CreateCommentInput,
  orgId: string,
  userId: string
) {
  await verifyTaskOrgAccess(taskId, orgId);

  return prisma.comment.create({
    data: {
      content: input.content,
      taskId,
      authorId: userId,
    },
    include: {
      author: { select: { id: true, name: true, email: true } },
    },
  });
}

export async function listComments(
  taskId: string,
  orgId: string,
  pagination: PaginationParams
) {
  await verifyTaskOrgAccess(taskId, orgId);

  const paginationArgs = buildPaginationArgs(pagination);

  const comments = await prisma.comment.findMany({
    ...paginationArgs,
    where: { taskId },
    include: {
      author: { select: { id: true, name: true, email: true } },
    },
  });

  return formatPaginatedResponse(comments, pagination.limit);
}

export async function updateComment(
  commentId: string,
  input: UpdateCommentInput,
  orgId: string,
  userId: string
) {
  const comment = await prisma.comment.findFirst({
    where: { id: commentId },
    include: {
      task: {
        include: { project: { select: { orgId: true } } },
      },
    },
  });

  if (!comment) {
    throw new NotFoundError('Comment');
  }

  if (comment.task.project.orgId !== orgId) {
    throw new ForbiddenError();
  }
  if (comment.authorId !== userId) {
    throw new ForbiddenError('You can only edit your own comments');
  }

  return prisma.comment.update({
    where: { id: commentId },
    data: { content: input.content },
    include: {
      author: { select: { id: true, name: true, email: true } },
    },
  });
}

export async function deleteComment(
  commentId: string,
  orgId: string,
  userId: string
) {
  const comment = await prisma.comment.findFirst({
    where: { id: commentId },
    include: {
      task: {
        include: { project: { select: { orgId: true } } },
      },
    },
  });

  if (!comment) {
    throw new NotFoundError('Comment');
  }

  if (comment.task.project.orgId !== orgId) {
    throw new ForbiddenError();
  }

  if (comment.authorId !== userId) {
    throw new ForbiddenError('You can only delete your own comments');
  }

  await prisma.comment.delete({ where: { id: commentId } });
}
