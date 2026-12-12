import { Router } from 'express';
import { requireStaff } from '../middlewares/requireStaff.js';
import { forgottenPackagesRouter } from './followUp.routes.js';

export const apiRouter = Router();

apiRouter.get('/health', (request, response) => {
  response.json({ status: 'ok' });
});

apiRouter.use('/forgotten-packages', requireStaff, forgottenPackagesRouter);
