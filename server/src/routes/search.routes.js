import { Router } from 'express';
import { listPackages } from '../controllers/search.controller.js';

// Se monta bajo /packages con requireStaff en routes/index.js. GET / no choca con
// GET /:code de la recogida porque sin código la ruta no coincide.
export const searchRouter = Router();

searchRouter.get('/', listPackages);
