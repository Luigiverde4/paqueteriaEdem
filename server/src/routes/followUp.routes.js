import { Router } from 'express';
import { listForgotten } from '../controllers/followUp.controller.js';

// El listado va en su propia ruta y no en /packages/forgotten para que no lo
// capture GET /packages/:code según el orden en que se monten los routers.
export const forgottenPackagesRouter = Router();

forgottenPackagesRouter.get('/', listForgotten);
