export const HTTP_OK = 200;
export const HTTP_CREATED = 201;
export const HTTP_NO_CONTENT = 204;
export const HTTP_BAD_REQUEST = 400;
export const HTTP_UNAUTHORIZED = 401;
export const HTTP_NOT_FOUND = 404;
export const HTTP_CONFLICT = 409;
export const HTTP_PAYLOAD_TOO_LARGE = 413;
export const HTTP_INTERNAL_SERVER_ERROR = 500;

// Lo lanzan los controllers y middlewares, y errorHandler lo convierte en
// { error: message } con su código, así no tienen que construir la respuesta.
// Los services no lo usan: lanzan los errores de domain/errors.js.
export function createHttpError(status, message) {
  const error = new Error(message);
  error.status = status;
  return error;
}
