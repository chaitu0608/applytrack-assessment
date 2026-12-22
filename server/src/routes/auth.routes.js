import { Router } from 'express';
import { register, login, me } from '../controllers/auth.controller.js';
import validate from '../middleware/validate.js';
import requireAuth from '../middleware/auth.js';
import asyncHandler from '../utils/asyncHandler.js';
import { registerSchema, loginSchema } from '../validators/auth.validators.js';

const router = Router();

router.post('/register', validate(registerSchema), asyncHandler(register));
router.post('/login', validate(loginSchema), asyncHandler(login));
router.get('/me', requireAuth, asyncHandler(me));

export default router;
