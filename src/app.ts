import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import swaggerUi from 'swagger-ui-express';
import { swaggerSpec } from './swagger';

import authRoutes from './modules/auth/auth.routes';
import projectRoutes from './modules/projects/project.routes';
import taskRoutes from './modules/tasks/task.routes';
import commentRoutes from './modules/comments/comment.routes';
import jobRoutes from './modules/jobs/job.routes';

import { errorHandler } from './middleware/errorHandler';

const app = express();
app.use(helmet({
  contentSecurityPolicy: false,
  strictTransportSecurity: false,
  crossOriginEmbedderPolicy: false,
}));
app.use(cors());                                
app.use(express.json({ limit: '10mb' }));       
app.use(morgan('dev'));                          
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, {
  customSiteTitle: 'TaskFlow API Documentation',
  customCss: '.swagger-ui .topbar { display: none }',
}));
app.get('/health', (_req, res) => {
  res.status(200).json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  });
});
app.use('/auth', authRoutes);
app.use('/projects', projectRoutes);          
app.use('/', taskRoutes);             
app.use('/', commentRoutes);          
app.use('/jobs', jobRoutes);          
app.use((_req, res) => {
  res.status(404).json({
    error: 'Route not found',
    code: 'ROUTE_NOT_FOUND',
    details: {},
  });
});

app.use(errorHandler);

export { app };
