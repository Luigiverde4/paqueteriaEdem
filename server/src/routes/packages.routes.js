import { Router } from 'express';
import { registerPackage } from '../controllers/packages.controller.js';

export const packagesRouter = Router();

packagesRouter.post('/', registerPackage);
