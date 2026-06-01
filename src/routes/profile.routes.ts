// src/routes/profile.routes.ts
// Profile routes. All require a valid session; Admin-only checks are enforced
// in the controller and by RLS.

import { Router } from 'express';
import { asyncHandler } from '../http/async-handler.js';
import { authenticate } from '../middleware/authenticate.js';
import * as profileController from '../controllers/profile.controller.js';

export const profileRouter = Router();

profileRouter.use(authenticate);

profileRouter.get('/', asyncHandler(profileController.listProfiles));
profileRouter.get('/:id', asyncHandler(profileController.getProfile));
profileRouter.patch('/:id/role', asyncHandler(profileController.assignRole));
