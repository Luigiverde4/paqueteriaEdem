const HTTP_NOT_FOUND = 404;
const HTTP_INTERNAL_SERVER_ERROR = 500;

// Las rutas /api que no existen responden en JSON, no con el HTML por defecto de Express.
export function notFoundHandler(request, response) {
  response.status(HTTP_NOT_FOUND).json({ error: 'Recurso no encontrado' });
}

export function errorHandler(error, request, response, next) {
  console.error(error);

  if (response.headersSent) {
    return next(error);
  }

  const status = error.status ?? HTTP_INTERNAL_SERVER_ERROR;
  const isClientError = status < HTTP_INTERNAL_SERVER_ERROR;
  const message = isClientError ? error.message : 'Error interno del servidor';

  response.status(status).json({ error: message });
}
