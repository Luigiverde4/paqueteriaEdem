import { Router } from 'express';
import {
  markLabelAsPrinted,
  registerPackage,
} from '../controllers/packages.controller.js';

export const packagesRouter = Router();

packagesRouter.post('/', registerPackage);
packagesRouter.post('/:code/label-printed', markLabelAsPrinted);
