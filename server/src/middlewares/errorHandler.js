import { z } from 'zod';
import {
  ConflictError,
  NotFoundError,
  UnauthorizedError,
  ValidationError,
} from '../domain/errors.js';
import {
  HTTP_BAD_REQUEST,
  HTTP_CONFLICT,
  HTTP_INTERNAL_SERVER_ERROR,
  HTTP_NOT_FOUND,
  HTTP_UNAUTHORIZED,
} from '../utils/httpError.js';

// Único sitio donde los errores de dominio se convierten en HTTP: así los services
// no conocen Express ni los códigos de estado.
const DOMAIN_ERROR_STATUSES = new Map([
  [ValidationError, HTTP_BAD_REQUEST],
  [NotFoundError, HTTP_NOT_FOUND],
  [ConflictError, HTTP_CONFLICT],
  [UnauthorizedError, HTTP_UNAUTHORIZED],
]);

// express.json responde a estos errores con mensajes en inglés y con detalles del
// parser; los sustituimos por mensajes en español para el usuario.
const BODY_PARSER_MESSAGES = {
  'entity.parse.failed': 'El cuerpo de la petición no es un JSON válido',
  'entity.too.large': 'La petición es demasiado grande',
};

// Las rutas /api que no existen responden en JSON, no con el HTML por defecto de Express.
export function notFoundHandler(request, response) {
  response.status(HTTP_NOT_FOUND).json({ error: 'Recurso no encontrado' });
}

function getErrorStatus(error) {
  if (error instanceof z.ZodError) {
    return HTTP_BAD_REQUEST;
  }
  return (
    error.status ??
    DOMAIN_ERROR_STATUSES.get(error.constructor) ??
    HTTP_INTERNAL_SERVER_ERROR
  );
}

function getClientErrorMessage(error) {
  // Solo el primer fallo: el cliente enseña un único mensaje, y cada schema lleva
  // sus textos en español para el usuario.
  if (error instanceof z.ZodError) {
    return error.issues[0].message;
  }
  return BODY_PARSER_MESSAGES[error.type] ?? error.message;
}

export function errorHandler(error, request, response, next) {
  if (response.headersSent) {
    console.error(error);
    return next(error);
  }

  const status = getErrorStatus(error);
  const isClientError = status < HTTP_INTERNAL_SERVER_ERROR;

  // Solo se registran los 5xx, que son fallos nuestros. Los 4xx ya se explican al
  // usuario y, si el JSON llega mal formado, el error lleva el cuerpo en crudo:
  // en un login, la contraseña acabaría en el log.
  if (!isClientError) {
    console.error(error);
  }
  const message = isClientError
    ? getClientErrorMessage(error)
    : 'Error interno del servidor';

  response.status(status).json({ error: message });
}
