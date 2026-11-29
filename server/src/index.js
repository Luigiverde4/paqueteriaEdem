import express from 'express';

const port = process.env.BACKEND_PORT;

const app = express();
app.use(express.static('../client'));

app.get('/api/health', (request, response) => {
  response.json({ status: 'ok' });
});

app.listen(port, () => {
  console.log(`Servidor escuchando en http://localhost:${port}`);
});
