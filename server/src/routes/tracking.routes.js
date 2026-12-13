import { Router } from 'express';
import { getTrackedPackages } from '../controllers/tracking.controller.js';
import { trackingRateLimit } from '../middlewares/trackingRateLimit.js';

// Es la única ruta de paquetes sin requireStaff: la usa el destinatario, que no
// tiene cuenta. Por eso el service solo devuelve código, estado y fecha, y el
// límite de intentos impide probar números de seguimiento en serie.
export const trackingRouter = Router();

trackingRouter.get('/:trackingNumber', trackingRateLimit, getTrackedPackages);
