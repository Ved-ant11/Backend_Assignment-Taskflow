import { Router } from 'express';
import * as taskController from './task.controller';
import { authenticate } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import {
  createTaskSchema,
  updateTaskSchema,
  taskIdParamSchema,
  projectTasksParamSchema,
  listTasksQuerySchema,
  assignTaskSchema,
  unassignParamSchema,
  bulkStatusUpdateSchema,
  searchTasksQuerySchema,
} from './task.schema';

const router = Router();
router.use(authenticate);
router.post(
  '/projects/:projectId/tasks',
  validate({ params: projectTasksParamSchema, body: createTaskSchema }),
  taskController.create
);
router.get(
  '/projects/:projectId/tasks',
  validate({ params: projectTasksParamSchema, query: listTasksQuerySchema }),
  taskController.list
);

router.get(
  '/tasks/search',
  validate({ query: searchTasksQuerySchema }),
  taskController.search
);

router.patch(
  '/tasks/bulk-status',
  validate({ body: bulkStatusUpdateSchema }),
  taskController.bulkStatusUpdate
);

router.get(
  '/tasks/:id',
  validate({ params: taskIdParamSchema }),
  taskController.getById
);
router.patch(
  '/tasks/:id',
  validate({ params: taskIdParamSchema, body: updateTaskSchema }),
  taskController.update
);
router.delete(
  '/tasks/:id',
  validate({ params: taskIdParamSchema }),
  taskController.remove
);
router.post(
  '/tasks/:id/assign',
  validate({ params: taskIdParamSchema, body: assignTaskSchema }),
  taskController.assign
);
router.delete(
  '/tasks/:id/assign/:userId',
  validate({ params: unassignParamSchema }),
  taskController.unassign
);

export default router;
