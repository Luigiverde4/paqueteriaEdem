import { Router } from 'express';
import { requireStaff } from '../middlewares/requireStaff.js';
import { authRouter } from './auth.routes.js';
import {
  forgottenPackagesRouter,
  packageFollowUpRouter,
} from './followUp.routes.js';
import { locationRouter } from './location.routes.js';
import { packagesRouter } from './packages.routes.js';
import { pickupRouter } from './pickup.routes.js';
import { statsRouter } from './stats.routes.js';

export const apiRouter = Router();

apiRouter.get('/health', (request, response) => {
  response.json({ status: 'ok' });
});

apiRouter.use('/auth', authRouter);
apiRouter.use('/forgotten-packages', requireStaff, forgottenPackagesRouter);
apiRouter.use('/stats', requireStaff, statsRouter);
// Los routers comparten /packages en un solo use: así requireStaff se
// ejecuta una vez aunque la ruta la resuelva el último.
apiRouter.use(
  '/packages',
  requireStaff,
  pickupRouter,
  packagesRouter,
  packageFollowUpRouter,
  locationRouter,
);
