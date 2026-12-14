import { Router } from 'express';
import {
  listForgotten,
  notify,
  returnToCarrier,
} from '../controllers/followUp.controller.js';
import { validateBody } from '../middlewares/validateBody.js';
import { notifySchema, returnSchema } from '../schemas/followUp.schema.js';

// El listado va en su propia ruta y no en /packages/forgotten para que no lo
// capture GET /packages/:code según el orden en que se monten los routers.
export const forgottenPackagesRouter = Router();

forgottenPackagesRouter.get('/', listForgotten);

// El aviso y la devolución cuelgan de /packages/:code porque actúan sobre un paquete.
export const packageFollowUpRouter = Router();

packageFollowUpRouter.post(
  '/:code/notifications',
  validateBody(notifySchema),
  notify,
);
packageFollowUpRouter.post(
  '/:code/return',
  validateBody(returnSchema),
  returnToCarrier,
);
