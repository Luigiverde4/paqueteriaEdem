import express from 'express';
import helmet from 'helmet';
import { z } from 'zod';
import { notFoundHandler, errorHandler } from './middlewares/errorHandler.js';
import { apiRouter } from './routes/index.js';

// El límite por defecto (100 KB) basta para todo menos para la firma de la
// recogida, que viaja como PNG en base64 dentro del JSON. Solo esa ruta acepta
// cuerpos grandes: así el login y el resto, que no los necesitan, no obligan al
// servidor a leer y analizar un mega de JSON en cada petición.
const JSON_BODY_LIMIT = '100kb';
const PICKUP_BODY_LIMIT = '1mb';
const PICKUP_PATH = '/api/v1/packages/:code/pickup';

// Cabeceras de seguridad para la API y las páginas: CSP que solo deja cargar
// scripts y estilos propios, nosniff, sin iframes de otras webs y sin
// X-Powered-By. Se quita upgrade-insecure-requests porque la app se sirve por
// http (en local o en la red del edificio) y el navegador intentaría pedir los
// ficheros por https, que no existe.
const HELMET_OPTIONS = {
  contentSecurityPolicy: {
    directives: { upgradeInsecureRequests: null },
  },
};

// Los schemas llevan sus mensajes en español; esto cubre los que no tienen uno
// propio (por ejemplo, un cuerpo que es un array en vez de un objeto).
z.config(z.locales.es());

export const app = express();

// La primera, para que las cabeceras vayan también en las respuestas de error.
app.use(helmet(HELMET_OPTIONS));
// Antes que el parser general: este rechazaría la firma por tamaño. Cuando el
// cuerpo ya está leído, el general deja pasar la petición sin volver a leerlo.
app.post(PICKUP_PATH, express.json({ limit: PICKUP_BODY_LIMIT }));
app.use(express.json({ limit: JSON_BODY_LIMIT }));
// Con extensions, /recepcion/olvidados sirve olvidados.html: así funcionan también
// las direcciones que se escriben a mano o se comparten sin la extensión.
app.use(express.static('../client', { extensions: ['html'] }));

app.use('/api/v1', apiRouter);

app.use('/api', notFoundHandler);
app.use(errorHandler);
