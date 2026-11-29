import { Router } from 'express';

apiRouter.get('/health', (request, response) => {
  response.json({ status: 'ok' });
});

export const apiRouter = Router();
