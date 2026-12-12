import express from 'express';
import { notFoundHandler, errorHandler } from './middlewares/errorHandler.js';
import { apiRouter } from './routes/index.js';

export const app = express();

app.use(express.json());
// Con extensions, /recepcion/olvidados sirve olvidados.html: así funcionan también
// las direcciones que se escriben a mano o se comparten sin la extensión.
app.use(express.static('../client', { extensions: ['html'] }));

app.use('/api/v1', apiRouter);

app.use('/api', notFoundHandler);
app.use(errorHandler);
