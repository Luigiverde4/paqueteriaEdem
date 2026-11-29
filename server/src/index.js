import express from 'express';
import { notFoundHandler, errorHandler } from './middlewares/errorHandler.js';

const port = process.env.BACKEND_PORT;

const app = express();
app.use(express.static('../client'));

app.get('/api/health', (request, response) => {
  response.json({ status: 'ok' });
});

app.use('/api', notFoundHandler);
app.use(errorHandler);

app.listen(port, () => {
  console.log(`Servidor escuchando en http://localhost:${port}`);
});
