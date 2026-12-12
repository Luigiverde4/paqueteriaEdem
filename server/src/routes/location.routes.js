import { Router } from 'express';
import { patchLocation } from '../controllers/location.controller.js';

// Se monta bajo /packages con requireStaff en routes/index.js.
export const locationRouter = Router();

locationRouter.patch('/:code/location', patchLocation);
