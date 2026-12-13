import { Router } from 'express';
import { getPendingLabels } from '../controllers/pendingLabels.controller.js';

// En su propia ruta y no en /packages/pending-labels para que no lo capture
// GET /packages/:code, igual que los olvidados.
export const pendingLabelsRouter = Router();

pendingLabelsRouter.get('/', getPendingLabels);
