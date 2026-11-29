import express from 'express';
import { notFoundHandler, errorHandler } from './middlewares/errorHandler.js';
import { apiRouter } from './routes/index.js';

export const app = express();

app.use(express.json());
app.use(express.static('../client'));

app.use('/api/v1', apiRouter);

app.use('/api', notFoundHandler);
app.use(errorHandler);
