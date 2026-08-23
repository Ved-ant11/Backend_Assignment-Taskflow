
import { Request, Response, NextFunction } from 'express';
import * as projectService from './project.service';

export async function create(req: Request, res: Response, next: NextFunction) {
  try {
    const project = await projectService.createProject(
      req.body,
      req.user!.orgId,
      req.user!.userId
    );
    res.status(201).json({ data: project });
  } catch (error) {
    next(error);
  }
}

export async function list(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await projectService.listProjects(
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
    const project = await projectService.getProject(
      (req.params.id as string),
      req.user!.orgId
    );
    res.status(200).json({ data: project });
  } catch (error) {
    next(error);
  }
}

export async function update(req: Request, res: Response, next: NextFunction) {
  try {
    const project = await projectService.updateProject(
      (req.params.id as string),
      req.body,
      req.user!.orgId
    );
    res.status(200).json({ data: project });
  } catch (error) {
    next(error);
  }
}

export async function remove(req: Request, res: Response, next: NextFunction) {
  try {
    await projectService.deleteProject((req.params.id as string), req.user!.orgId);
    res.status(200).json({ message: 'Project deleted successfully' });
  } catch (error) {
    next(error);
  }
}

export async function dashboard(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await projectService.getProjectDashboard(
      (req.params.id as string),
      req.user!.orgId
    );
    res.status(200).json({ data: result });
  } catch (error) {
    next(error);
  }
}
