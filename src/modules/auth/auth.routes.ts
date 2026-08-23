
import { Router } from 'express';
import * as authController from './auth.controller';
import { validate } from '../../middleware/validate';
import { authenticate } from '../../middleware/auth';
import { authRateLimiter } from '../../middleware/rateLimiter';
import {
  registerSchema,
  loginSchema,
  refreshSchema,
  logoutSchema,
} from './auth.schema';

const router = Router();

router.post(
  '/register',
  authRateLimiter,
  validate({ body: registerSchema }),
  authController.register
);

router.post(
  '/login',
  authRateLimiter,
  validate({ body: loginSchema }),
  authController.login
);

router.post(
  '/refresh',
  authRateLimiter,
  validate({ body: refreshSchema }),
  authController.refresh
);

router.post(
  '/logout',
  authRateLimiter,
  validate({ body: logoutSchema }),
  authController.logout
);

router.post(
  '/logout-all',
  authenticate,
  authController.logoutAll
);

export default router;
