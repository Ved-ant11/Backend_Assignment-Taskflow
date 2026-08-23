
import { z } from 'zod';
import { paginationSchema } from '../../utils/pagination';

export const createCommentSchema = z.object({
  content: z.string().min(1, 'Comment content is required').max(5000),
});

export const updateCommentSchema = z.object({
  content: z.string().min(1, 'Comment content is required').max(5000),
});

export const commentIdParamSchema = z.object({
  id: z.string().uuid('Invalid comment ID'),
});

export const taskCommentsParamSchema = z.object({
  taskId: z.string().uuid('Invalid task ID'),
});

export const listCommentsQuerySchema = paginationSchema;

export type CreateCommentInput = z.infer<typeof createCommentSchema>;
export type UpdateCommentInput = z.infer<typeof updateCommentSchema>;
