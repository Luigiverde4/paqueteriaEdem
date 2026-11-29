import { app } from './app.js';

const port = process.env.BACKEND_PORT;

app.listen(port, () => {
  console.log(`Servidor escuchando en http://localhost:${port}`);
});
