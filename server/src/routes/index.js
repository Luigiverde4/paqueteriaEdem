import { Router } from 'express';
import { requireStaff } from '../middlewares/requireStaff.js';
import { packagesRouter } from './packages.routes.js';

export const apiRouter = Router();

apiRouter.get('/health', (request, response) => {
  response.json({ status: 'ok' });
});

apiRouter.use('/packages', requireStaff, packagesRouter);
