
import { Router } from 'express';
import * as jobController from './job.controller';
import { authenticate } from '../../middleware/auth';

const router = Router();

router.use(authenticate);

router.get('/:id', jobController.getStatus);

export default router;
