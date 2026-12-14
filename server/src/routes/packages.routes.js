import { Router } from 'express';
import {
  markLabelAsPrinted,
  registerPackage,
} from '../controllers/packages.controller.js';
import { validateBody } from '../middlewares/validateBody.js';
import { registerPackageSchema } from '../schemas/packages.schema.js';

export const packagesRouter = Router();

packagesRouter.post('/', validateBody(registerPackageSchema), registerPackage);
packagesRouter.post('/:code/label-printed', markLabelAsPrinted);
