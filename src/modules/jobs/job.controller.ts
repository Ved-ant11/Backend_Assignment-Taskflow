
import { Request, Response, NextFunction } from 'express';
import * as jobService from './job.service';

export async function getStatus(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await jobService.getJobStatus((req.params.id as string));
    res.status(200).json({ data: result });
  } catch (error) {
    next(error);
  }
}
