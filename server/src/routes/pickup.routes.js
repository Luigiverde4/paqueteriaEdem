import { Router } from 'express';
import {
  getPackage,
  getPackageSignature,
  postPickup,
} from '../controllers/pickup.controller.js';
import { validateBody } from '../middlewares/validateBody.js';
import { pickupSchema } from '../schemas/pickup.schema.js';

// Se monta bajo /packages con requireStaff en routes/index.js.
export const pickupRouter = Router();

pickupRouter.get('/:code', getPackage);
pickupRouter.post('/:code/pickup', validateBody(pickupSchema), postPickup);
pickupRouter.get('/:code/signature', getPackageSignature);
