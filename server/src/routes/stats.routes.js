import { Router } from 'express';
import { getStatsHandler } from '../controllers/stats.controller.js';

// En su propia ruta y no en /packages/stats para que no lo capture
// GET /packages/:code, igual que los olvidados.
export const statsRouter = Router();

statsRouter.get('/', getStatsHandler);
