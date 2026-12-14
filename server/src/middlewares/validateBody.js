// Valida y sustituye request.body; si falla, el ZodError llega a errorHandler. Sin
// cuerpo se valida un objeto vacío, para que el error diga qué campo falta. En
// Express 5 request.query es de solo lectura: la query y los params se validan
// con schema.parse() en el controller.
export function validateBody(schema) {
  return (request, response, next) => {
    request.body = schema.parse(request.body ?? {});
    next();
  };
}
