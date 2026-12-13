import { Router } from 'express';
import { getTrackedPackages } from '../controllers/tracking.controller.js';

// Es la única ruta de paquetes sin requireStaff: la usa el destinatario, que no
// tiene cuenta. Por eso el service solo devuelve código, estado y fecha.
export const trackingRouter = Router();

trackingRouter.get('/:trackingNumber', getTrackedPackages);
