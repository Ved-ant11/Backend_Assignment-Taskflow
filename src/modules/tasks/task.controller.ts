import { Request, Response, NextFunction } from 'express';
import * as taskService from './task.service';

export async function create(req: Request, res: Response, next: NextFunction) {
  try {
    const task = await taskService.createTask(
      (req.params.projectId as string),
      req.body,
      req.user!.orgId,
      req.user!.userId
    );
    res.status(201).json({ data: task });
  } catch (error) {
    next(error);
  }
}

export async function list(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await taskService.listTasks(
      (req.params.projectId as string),
      req.user!.orgId,
      req.query as any
    );
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
}

export async function getById(req: Request, res: Response, next: NextFunction) {
  try {
    const task = await taskService.getTask((req.params.id as string), req.user!.orgId);
    res.status(200).json({ data: task });
  } catch (error) {
    next(error);
  }
}

export async function update(req: Request, res: Response, next: NextFunction) {
  try {
    const task = await taskService.updateTask(
      (req.params.id as string),
      req.body,
      req.user!.orgId
    );
    res.status(200).json({ data: task });
  } catch (error) {
    next(error);
  }
}

export async function remove(req: Request, res: Response, next: NextFunction) {
  try {
    await taskService.deleteTask((req.params.id as string), req.user!.orgId);
    res.status(200).json({ message: 'Task deleted successfully' });
  } catch (error) {
    next(error);
  }
}

export async function assign(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await taskService.assignTask(
      (req.params.id as string),
      req.body.userId,
      req.user!.orgId,
      req.user!.userId
    );
    res.status(201).json({
      data: result.assignment,
      jobId: result.jobId,
      message: 'User assigned to task. Email notification queued.',
    });
  } catch (error) {
    next(error);
  }
}

export async function unassign(req: Request, res: Response, next: NextFunction) {
  try {
    await taskService.unassignTask(
      (req.params.id as string),
      (req.params.userId as string),
      req.user!.orgId
    );
    res.status(200).json({ message: 'User unassigned from task' });
  } catch (error) {
    next(error);
  }
}

export async function bulkStatusUpdate(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await taskService.bulkStatusUpdate(
      req.body,
      req.user!.orgId
    );
    res.status(200).json({ data: result });
  } catch (error) {
    next(error);
  }
}

export async function search(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await taskService.searchTasks(
      req.query.q as string,
      req.user!.orgId,
      req.query as any
    );
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
}
