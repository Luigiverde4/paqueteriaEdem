import { Router } from 'express';
import { requireStaff } from '../middlewares/requireStaff.js';
import {
  forgottenPackagesRouter,
  packageFollowUpRouter,
} from './followUp.routes.js';
import { pickupRouter } from './pickup.routes.js';

export const apiRouter = Router();

apiRouter.get('/health', (request, response) => {
  response.json({ status: 'ok' });
});

apiRouter.use('/forgotten-packages', requireStaff, forgottenPackagesRouter);
apiRouter.use('/packages', requireStaff, packageFollowUpRouter);
apiRouter.use('/packages', requireStaff, pickupRouter);
