
import { Router } from 'express';
import * as projectController from './project.controller';
import { authenticate } from '../../middleware/auth';
import { requireRole } from '../../middleware/rbac';
import { validate } from '../../middleware/validate';
import {
  createProjectSchema,
  updateProjectSchema,
  projectIdParamSchema,
  listProjectsQuerySchema,
} from './project.schema';

const router = Router();

router.use(authenticate);

router.post(
  '/',
  validate({ body: createProjectSchema }),
  projectController.create
);

router.get(
  '/',
  validate({ query: listProjectsQuerySchema }),
  projectController.list
);

router.get(
  '/:id',
  validate({ params: projectIdParamSchema }),
  projectController.getById
);

router.patch(
  '/:id',
  validate({ params: projectIdParamSchema, body: updateProjectSchema }),
  projectController.update
);

router.delete(
  '/:id',
  requireRole('org_admin'),
  validate({ params: projectIdParamSchema }),
  projectController.remove
);

router.get(
  '/:id/dashboard',
  validate({ params: projectIdParamSchema }),
  projectController.dashboard
);

export default router;
