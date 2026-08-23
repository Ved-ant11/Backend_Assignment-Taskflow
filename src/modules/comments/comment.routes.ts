
import { Router } from 'express';
import * as commentController from './comment.controller';
import { authenticate } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import {
  createCommentSchema,
  updateCommentSchema,
  commentIdParamSchema,
  taskCommentsParamSchema,
  listCommentsQuerySchema,
} from './comment.schema';

const router = Router();

router.use(authenticate);

router.post(
  '/tasks/:taskId/comments',
  validate({ params: taskCommentsParamSchema, body: createCommentSchema }),
  commentController.create
);

router.get(
  '/tasks/:taskId/comments',
  validate({ params: taskCommentsParamSchema, query: listCommentsQuerySchema }),
  commentController.list
);

router.patch(
  '/comments/:id',
  validate({ params: commentIdParamSchema, body: updateCommentSchema }),
  commentController.update
);

router.delete(
  '/comments/:id',
  validate({ params: commentIdParamSchema }),
  commentController.remove
);

export default router;
