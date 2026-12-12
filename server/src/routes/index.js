import { Router } from 'express';
import { requireStaff } from '../middlewares/requireStaff.js';
import { packagesRouter } from './packages.routes.js';
import { pickupRouter } from './pickup.routes.js';

export const apiRouter = Router();

apiRouter.get('/health', (request, response) => {
  response.json({ status: 'ok' });
});

// Los dos routers comparten /packages en un solo use: así requireStaff se
// ejecuta una vez aunque la ruta la resuelva el segundo.
apiRouter.use('/packages', requireStaff, pickupRouter, packagesRouter);
