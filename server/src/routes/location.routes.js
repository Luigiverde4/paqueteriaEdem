import { Router } from 'express';
import { patchLocation } from '../controllers/location.controller.js';
import { validateBody } from '../middlewares/validateBody.js';
import { changeLocationSchema } from '../schemas/location.schema.js';

// Se monta bajo /packages con requireStaff en routes/index.js.
export const locationRouter = Router();

locationRouter.patch(
  '/:code/location',
  validateBody(changeLocationSchema),
  patchLocation,
);
