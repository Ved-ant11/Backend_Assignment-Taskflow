import { z } from 'zod';
import { paginationSchema } from '../../utils/pagination';

export const createTaskSchema = z.object({
  title: z.string().min(1, 'Task title is required').max(500),
  description: z.string().max(5000).optional(),
  status: z.enum(['todo', 'in_progress', 'review', 'done']).optional(),
  priority: z.enum(['low', 'medium', 'high', 'urgent']).optional(),
  dueDate: z.string().datetime().optional().nullable(),
});

export const updateTaskSchema = z.object({
  title: z.string().min(1).max(500).optional(),
  description: z.string().max(5000).optional().nullable(),
  status: z.enum(['todo', 'in_progress', 'review', 'done']).optional(),
  priority: z.enum(['low', 'medium', 'high', 'urgent']).optional(),
  dueDate: z.string().datetime().optional().nullable(),
});

export const taskIdParamSchema = z.object({
  id: z.string().uuid('Invalid task ID'),
});

export const projectTasksParamSchema = z.object({
  projectId: z.string().uuid('Invalid project ID'),
});
export const listTasksQuerySchema = paginationSchema.extend({
  status: z.string().optional(),         
  priority: z.string().optional(),      
  assignee: z.string().uuid().optional(),
  due_before: z.string().datetime().optional(),
  due_after: z.string().datetime().optional(),
});
export const assignTaskSchema = z.object({
  userId: z.string().uuid('Invalid user ID'),
});

export const unassignParamSchema = z.object({
  id: z.string().uuid('Invalid task ID'),
  userId: z.string().uuid('Invalid user ID'),
});

export const bulkStatusUpdateSchema = z.object({
  taskIds: z.array(z.string().uuid()).min(1, 'At least one task ID required').max(100),
  status: z.enum(['todo', 'in_progress', 'review', 'done']),
});
export const searchTasksQuerySchema = paginationSchema.extend({
  q: z.string().min(1, 'Search query is required'),
});

export type CreateTaskInput = z.infer<typeof createTaskSchema>;
export type UpdateTaskInput = z.infer<typeof updateTaskSchema>;
export type ListTasksQuery = z.infer<typeof listTasksQuerySchema>;
export type BulkStatusUpdateInput = z.infer<typeof bulkStatusUpdateSchema>;
