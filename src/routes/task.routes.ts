// src/routes/task.routes.ts
// Task routes. All require a valid session (authenticate). Role/ownership checks
// happen in the controller/service and RLS.

import { Router } from 'express';
import { asyncHandler } from '../http/async-handler.js';
import { authenticate } from '../middleware/authenticate.js';
import * as taskController from '../controllers/task.controller.js';

export const taskRouter = Router();

taskRouter.use(authenticate);

taskRouter.get('/', asyncHandler(taskController.listTasks));
taskRouter.post('/', asyncHandler(taskController.createTask));
taskRouter.get('/:id', asyncHandler(taskController.getTask));
taskRouter.patch('/:id', asyncHandler(taskController.updateTask));
taskRouter.delete('/:id', asyncHandler(taskController.deleteTask));
taskRouter.get('/:id/audit', asyncHandler(taskController.listTaskAudit));
