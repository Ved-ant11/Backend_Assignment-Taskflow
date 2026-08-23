
import { Request, Response, NextFunction } from 'express';
import * as commentService from './comment.service';

export async function create(req: Request, res: Response, next: NextFunction) {
  try {
    const comment = await commentService.createComment(
      (req.params.taskId as string),
      req.body,
      req.user!.orgId,
      req.user!.userId
    );
    res.status(201).json({ data: comment });
  } catch (error) {
    next(error);
  }
}

export async function list(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await commentService.listComments(
      (req.params.taskId as string),
      req.user!.orgId,
      req.query as any
    );
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
}

export async function update(req: Request, res: Response, next: NextFunction) {
  try {
    const comment = await commentService.updateComment(
      (req.params.id as string),
      req.body,
      req.user!.orgId,
      req.user!.userId
    );
    res.status(200).json({ data: comment });
  } catch (error) {
    next(error);
  }
}

export async function remove(req: Request, res: Response, next: NextFunction) {
  try {
    await commentService.deleteComment(
      (req.params.id as string),
      req.user!.orgId,
      req.user!.userId
    );
    res.status(200).json({ message: 'Comment deleted successfully' });
  } catch (error) {
    next(error);
  }
}
