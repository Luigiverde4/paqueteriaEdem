import express from 'express';
import { notFoundHandler, errorHandler } from './middlewares/errorHandler.js';
import { apiRouter } from './routes/index.js';

// El límite por defecto (100 KB) se queda corto para la firma de la recogida,
// que viaja como PNG en base64 dentro del JSON.
const JSON_BODY_LIMIT = '1mb';

export const app = express();

app.use(express.json({ limit: JSON_BODY_LIMIT }));
// Con extensions, /recepcion/olvidados sirve olvidados.html: así funcionan también
// las direcciones que se escriben a mano o se comparten sin la extensión.
app.use(express.static('../client', { extensions: ['html'] }));

app.use('/api/v1', apiRouter);

app.use('/api', notFoundHandler);
app.use(errorHandler);
