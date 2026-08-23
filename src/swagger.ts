import swaggerJsdoc from 'swagger-jsdoc';

const options: swaggerJsdoc.Options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'TaskFlow API',
      version: '1.0.0',
      description:
        'A lightweight multi-tenant project management API with background job processing.',
      contact: {
        name: 'TaskFlow Support',
      },
    },
    servers: [
      {
        url: process.env.API_BASE_URL || 'http://localhost:3000',
        description: process.env.NODE_ENV === 'production' ? 'Production server' : 'Local development',
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          description: 'Enter your JWT access token',
        },
      },
      schemas: {
        Error: {
          type: 'object',
          properties: {
            error: { type: 'string', example: 'Resource not found' },
            code: { type: 'string', example: 'RESOURCE_NOT_FOUND' },
            details: { type: 'object' },
          },
        },
        PaginatedResponse: {
          type: 'object',
          properties: {
            data: { type: 'array', items: {} },
            next_cursor: { type: 'string', nullable: true },
          },
        },
        RegisterRequest: {
          type: 'object',
          required: ['email', 'password', 'name', 'organizationName'],
          properties: {
            email: { type: 'string', format: 'email', example: 'user@example.com' },
            password: { type: 'string', minLength: 8, example: 'securePassword123' },
            name: { type: 'string', example: 'John Doe' },
            organizationName: { type: 'string', example: 'Acme Corp' },
          },
        },
        LoginRequest: {
          type: 'object',
          required: ['email', 'password'],
          properties: {
            email: { type: 'string', format: 'email', example: 'user@example.com' },
            password: { type: 'string', example: 'securePassword123' },
          },
        },
        AuthResponse: {
          type: 'object',
          properties: {
            user: {
              type: 'object',
              properties: {
                id: { type: 'string', format: 'uuid' },
                email: { type: 'string' },
                name: { type: 'string' },
              },
            },
            organization: {
              type: 'object',
              properties: {
                id: { type: 'string', format: 'uuid' },
                name: { type: 'string' },
              },
            },
            accessToken: { type: 'string' },
            refreshToken: { type: 'string' },
          },
        },
        RefreshRequest: {
          type: 'object',
          required: ['refreshToken'],
          properties: {
            refreshToken: { type: 'string' },
          },
        },
        CreateProjectRequest: {
          type: 'object',
          required: ['name'],
          properties: {
            name: { type: 'string', example: 'Website Redesign' },
            description: { type: 'string', example: 'Redesign the company website' },
          },
        },
        Project: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            name: { type: 'string' },
            description: { type: 'string', nullable: true },
            orgId: { type: 'string', format: 'uuid' },
            createdBy: { type: 'string', format: 'uuid' },
            createdAt: { type: 'string', format: 'date-time' },
            updatedAt: { type: 'string', format: 'date-time' },
          },
        },
        ProjectDashboard: {
          type: 'object',
          properties: {
            projectId: { type: 'string', format: 'uuid' },
            projectName: { type: 'string' },
            taskCounts: {
              type: 'object',
              properties: {
                todo: { type: 'integer' },
                in_progress: { type: 'integer' },
                review: { type: 'integer' },
                done: { type: 'integer' },
                total: { type: 'integer' },
              },
            },
          },
        },
        CreateTaskRequest: {
          type: 'object',
          required: ['title'],
          properties: {
            title: { type: 'string', example: 'Implement login page' },
            description: { type: 'string', example: 'Create the login page with form validation' },
            status: { type: 'string', enum: ['todo', 'in_progress', 'review', 'done'], default: 'todo' },
            priority: { type: 'string', enum: ['low', 'medium', 'high', 'urgent'], default: 'medium' },
            dueDate: { type: 'string', format: 'date-time', nullable: true },
          },
        },
        Task: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            title: { type: 'string' },
            description: { type: 'string', nullable: true },
            status: { type: 'string', enum: ['todo', 'in_progress', 'review', 'done'] },
            priority: { type: 'string', enum: ['low', 'medium', 'high', 'urgent'] },
            projectId: { type: 'string', format: 'uuid' },
            createdBy: { type: 'string', format: 'uuid' },
            dueDate: { type: 'string', format: 'date-time', nullable: true },
            createdAt: { type: 'string', format: 'date-time' },
            updatedAt: { type: 'string', format: 'date-time' },
          },
        },
        AssignTaskRequest: {
          type: 'object',
          required: ['userId'],
          properties: {
            userId: { type: 'string', format: 'uuid', description: 'ID of the user to assign' },
          },
        },
        BulkStatusUpdateRequest: {
          type: 'object',
          required: ['taskIds', 'status'],
          properties: {
            taskIds: {
              type: 'array',
              items: { type: 'string', format: 'uuid' },
              description: 'Array of task IDs to update',
            },
            status: {
              type: 'string',
              enum: ['todo', 'in_progress', 'review', 'done'],
            },
          },
        },
        CreateCommentRequest: {
          type: 'object',
          required: ['content'],
          properties: {
            content: { type: 'string', example: 'Great progress on this task!' },
          },
        },
        Comment: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            content: { type: 'string' },
            taskId: { type: 'string', format: 'uuid' },
            authorId: { type: 'string', format: 'uuid' },
            createdAt: { type: 'string', format: 'date-time' },
            updatedAt: { type: 'string', format: 'date-time' },
          },
        },
        JobStatus: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            status: { type: 'string', enum: ['pending', 'active', 'completed', 'failed'] },
            data: { type: 'object' },
            result: { type: 'object', nullable: true },
            failedReason: { type: 'string', nullable: true },
            attemptsMade: { type: 'integer' },
            maxAttempts: { type: 'integer' },
            createdAt: { type: 'string', format: 'date-time' },
            processedAt: { type: 'string', format: 'date-time', nullable: true },
            completedAt: { type: 'string', format: 'date-time', nullable: true },
          },
        },
      },
    },
    paths: {
      '/auth/register': {
        post: {
          tags: ['Authentication'],
          summary: 'Register a new user and organization',
          description: 'Creates a new user account, organization, and assigns the user as org_admin. Rate limited: 10 req/min/IP.',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/RegisterRequest' },
              },
            },
          },
          responses: {
            201: {
              description: 'Registration successful',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/AuthResponse' },
                },
              },
            },
            400: { description: 'Validation error', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } },
            409: { description: 'Email already registered', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } },
            429: { description: 'Rate limit exceeded', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } },
          },
        },
      },
      '/auth/login': {
        post: {
          tags: ['Authentication'],
          summary: 'Login with email and password',
          description: 'Returns access and refresh tokens. Rate limited: 10 req/min/IP.',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/LoginRequest' },
              },
            },
          },
          responses: {
            200: {
              description: 'Login successful',
              content: { 'application/json': { schema: { $ref: '#/components/schemas/AuthResponse' } } },
            },
            401: { description: 'Invalid credentials', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } },
            429: { description: 'Rate limit exceeded' },
          },
        },
      },
      '/auth/refresh': {
        post: {
          tags: ['Authentication'],
          summary: 'Refresh access token',
          description: 'Issues a new access + refresh token pair. The old refresh token is revoked (rotation). Rate limited: 10 req/min/IP.',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/RefreshRequest' },
              },
            },
          },
          responses: {
            200: { description: 'Tokens refreshed', content: { 'application/json': { schema: { $ref: '#/components/schemas/AuthResponse' } } } },
            401: { description: 'Invalid or revoked refresh token' },
          },
        },
      },
      '/auth/logout': {
        post: {
          tags: ['Authentication'],
          summary: 'Logout (revoke refresh token)',
          description: 'Revokes the provided refresh token. Rate limited: 10 req/min/IP.',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/RefreshRequest' },
              },
            },
          },
          responses: {
            200: { description: 'Logged out successfully' },
          },
        },
      },
      '/auth/logout-all': {
        post: {
          tags: ['Authentication'],
          summary: 'Logout from all devices',
          description: 'Revokes all refresh tokens for the authenticated user.',
          security: [{ bearerAuth: [] }],
          responses: {
            200: { description: 'Logged out from all devices' },
            401: { description: 'Authentication required' },
          },
        },
      },
      '/projects': {
        post: {
          tags: ['Projects'],
          summary: 'Create a new project',
          security: [{ bearerAuth: [] }],
          requestBody: {
            required: true,
            content: { 'application/json': { schema: { $ref: '#/components/schemas/CreateProjectRequest' } } },
          },
          responses: {
            201: { description: 'Project created', content: { 'application/json': { schema: { properties: { data: { $ref: '#/components/schemas/Project' } } } } } },
          },
        },
        get: {
          tags: ['Projects'],
          summary: 'List projects in your organization',
          security: [{ bearerAuth: [] }],
          parameters: [
            { name: 'cursor', in: 'query', schema: { type: 'string' }, description: 'Pagination cursor' },
            { name: 'limit', in: 'query', schema: { type: 'integer', default: 20 }, description: 'Items per page (max 100)' },
          ],
          responses: {
            200: { description: 'Paginated list of projects', content: { 'application/json': { schema: { $ref: '#/components/schemas/PaginatedResponse' } } } },
          },
        },
      },
      '/projects/{id}': {
        get: {
          tags: ['Projects'],
          summary: 'Get project details',
          security: [{ bearerAuth: [] }],
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
          responses: {
            200: { description: 'Project details' },
            403: { description: 'Access denied (cross-tenant)' },
            404: { description: 'Project not found' },
          },
        },
        patch: {
          tags: ['Projects'],
          summary: 'Update project',
          security: [{ bearerAuth: [] }],
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
          requestBody: { content: { 'application/json': { schema: { $ref: '#/components/schemas/CreateProjectRequest' } } } },
          responses: { 200: { description: 'Project updated' } },
        },
        delete: {
          tags: ['Projects'],
          summary: 'Delete project (org_admin only)',
          security: [{ bearerAuth: [] }],
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
          responses: {
            200: { description: 'Project deleted' },
            403: { description: 'Insufficient permissions' },
          },
        },
      },
      '/projects/{id}/dashboard': {
        get: {
          tags: ['Projects'],
          summary: 'Project dashboard with task counts by status',
          security: [{ bearerAuth: [] }],
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
          responses: {
            200: { description: 'Dashboard data', content: { 'application/json': { schema: { properties: { data: { $ref: '#/components/schemas/ProjectDashboard' } } } } } },
          },
        },
      },
      '/projects/{projectId}/tasks': {
        post: {
          tags: ['Tasks'],
          summary: 'Create a new task in a project',
          security: [{ bearerAuth: [] }],
          parameters: [{ name: 'projectId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
          requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/CreateTaskRequest' } } } },
          responses: { 201: { description: 'Task created' } },
        },
        get: {
          tags: ['Tasks'],
          summary: 'List tasks with filters and pagination',
          security: [{ bearerAuth: [] }],
          parameters: [
            { name: 'projectId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
            { name: 'status', in: 'query', schema: { type: 'string' }, description: 'Comma-separated: todo,in_progress,review,done' },
            { name: 'priority', in: 'query', schema: { type: 'string' }, description: 'Comma-separated: low,medium,high,urgent' },
            { name: 'assignee', in: 'query', schema: { type: 'string', format: 'uuid' }, description: 'Filter by assigned user ID' },
            { name: 'due_before', in: 'query', schema: { type: 'string', format: 'date-time' } },
            { name: 'due_after', in: 'query', schema: { type: 'string', format: 'date-time' } },
            { name: 'cursor', in: 'query', schema: { type: 'string' } },
            { name: 'limit', in: 'query', schema: { type: 'integer', default: 20 } },
          ],
          responses: { 200: { description: 'Paginated list of tasks' } },
        },
      },
      '/tasks/{id}': {
        get: {
          tags: ['Tasks'],
          summary: 'Get task details',
          security: [{ bearerAuth: [] }],
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
          responses: { 200: { description: 'Task details' }, 403: { description: 'Cross-tenant access denied' }, 404: { description: 'Task not found' } },
        },
        patch: {
          tags: ['Tasks'],
          summary: 'Update task',
          security: [{ bearerAuth: [] }],
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
          requestBody: { content: { 'application/json': { schema: { $ref: '#/components/schemas/CreateTaskRequest' } } } },
          responses: { 200: { description: 'Task updated' } },
        },
        delete: {
          tags: ['Tasks'],
          summary: 'Soft-delete task',
          security: [{ bearerAuth: [] }],
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
          responses: { 200: { description: 'Task deleted' } },
        },
      },
      '/tasks/{id}/assign': {
        post: {
          tags: ['Tasks'],
          summary: 'Assign a user to a task',
          description: 'Assigns a user and enqueues an async email notification. The assignee must belong to the same organization.',
          security: [{ bearerAuth: [] }],
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
          requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/AssignTaskRequest' } } } },
          responses: {
            201: { description: 'User assigned, email notification queued' },
            400: { description: 'Assignee not in same organization' },
            409: { description: 'User already assigned' },
          },
        },
      },
      '/tasks/{id}/assign/{userId}': {
        delete: {
          tags: ['Tasks'],
          summary: 'Unassign a user from a task',
          security: [{ bearerAuth: [] }],
          parameters: [
            { name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
            { name: 'userId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
          ],
          responses: { 200: { description: 'User unassigned' } },
        },
      },
      '/tasks/bulk-status': {
        patch: {
          tags: ['Tasks'],
          summary: '★ Bulk update task statuses',
          security: [{ bearerAuth: [] }],
          requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/BulkStatusUpdateRequest' } } } },
          responses: { 200: { description: 'Tasks updated' } },
        },
      },
      '/tasks/search': {
        get: {
          tags: ['Tasks'],
          summary: '★ Full-text search tasks',
          description: 'Searches task title and description using PostgreSQL full-text search.',
          security: [{ bearerAuth: [] }],
          parameters: [
            { name: 'q', in: 'query', required: true, schema: { type: 'string' }, description: 'Search query' },
            { name: 'cursor', in: 'query', schema: { type: 'string' } },
            { name: 'limit', in: 'query', schema: { type: 'integer', default: 20 } },
          ],
          responses: { 200: { description: 'Search results' } },
        },
      },
      '/tasks/{taskId}/comments': {
        post: {
          tags: ['Comments'],
          summary: 'Add a comment to a task',
          security: [{ bearerAuth: [] }],
          parameters: [{ name: 'taskId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
          requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/CreateCommentRequest' } } } },
          responses: { 201: { description: 'Comment created' } },
        },
        get: {
          tags: ['Comments'],
          summary: 'List comments on a task',
          security: [{ bearerAuth: [] }],
          parameters: [
            { name: 'taskId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
            { name: 'cursor', in: 'query', schema: { type: 'string' } },
            { name: 'limit', in: 'query', schema: { type: 'integer', default: 20 } },
          ],
          responses: { 200: { description: 'Paginated comments' } },
        },
      },
      '/comments/{id}': {
        patch: {
          tags: ['Comments'],
          summary: 'Update own comment',
          security: [{ bearerAuth: [] }],
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
          requestBody: { content: { 'application/json': { schema: { $ref: '#/components/schemas/CreateCommentRequest' } } } },
          responses: { 200: { description: 'Comment updated' }, 403: { description: 'Not the author' } },
        },
        delete: {
          tags: ['Comments'],
          summary: 'Delete own comment',
          security: [{ bearerAuth: [] }],
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
          responses: { 200: { description: 'Comment deleted' }, 403: { description: 'Not the author' } },
        },
      },
      '/jobs/{id}': {
        get: {
          tags: ['Jobs'],
          summary: 'Get background job status',
          description: 'Returns job ID, current status (pending/active/completed/failed), and metadata.',
          security: [{ bearerAuth: [] }],
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
          responses: {
            200: { description: 'Job status', content: { 'application/json': { schema: { properties: { data: { $ref: '#/components/schemas/JobStatus' } } } } } },
            404: { description: 'Job not found' },
          },
        },
      },
      '/health': {
        get: {
          tags: ['System'],
          summary: 'Health check',
          responses: {
            200: {
              description: 'Service is healthy',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      status: { type: 'string', example: 'ok' },
                      timestamp: { type: 'string', format: 'date-time' },
                      uptime: { type: 'number' },
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
  },
  apis: [], 
};

export const swaggerSpec = swaggerJsdoc(options);
