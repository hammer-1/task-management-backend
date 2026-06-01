// src/routes/auth.routes.ts
// Auth routes. login/logout are public; /me requires a valid session.

import { Router } from 'express';
import { asyncHandler } from '../http/async-handler.js';
import { authenticate } from '../middleware/authenticate.js';
import * as authController from '../controllers/auth.controller.js';

export const authRouter = Router();

authRouter.post('/login', asyncHandler(authController.login));
authRouter.post('/logout', asyncHandler(authController.logout));
authRouter.get('/me', authenticate, asyncHandler(authController.me));
