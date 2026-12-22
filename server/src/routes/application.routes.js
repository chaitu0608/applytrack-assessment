import { Router } from 'express';
import * as ctrl from '../controllers/application.controller.js';
import validate from '../middleware/validate.js';
import requireAuth from '../middleware/auth.js';
import asyncHandler from '../utils/asyncHandler.js';
import {
  createApplicationSchema,
  updateApplicationSchema,
  listQuerySchema,
} from '../validators/application.validators.js';

const router = Router();

router.use(requireAuth); // every route below needs a logged-in user

router.get('/', validate(listQuerySchema, 'query'), asyncHandler(ctrl.listApplications));
router.get('/stats', asyncHandler(ctrl.getStats)); // must be declared before '/:id'
router.post('/', validate(createApplicationSchema), asyncHandler(ctrl.createApplication));
router.get('/:id', asyncHandler(ctrl.getApplication));
router.patch('/:id', validate(updateApplicationSchema), asyncHandler(ctrl.updateApplication));
router.delete('/:id', asyncHandler(ctrl.deleteApplication));

export default router;
