import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { IS_PRODUCTION, SESSION_SECRET } from '../config.js';

// Nombre propio y no «session»: las cookies no se separan por puerto, y otra app
// en localhost con una cookie «session» haría que leyéramos la suya.
export const SESSION_COOKIE_NAME = 'paqueteria_session';

// Un turno de recepción: no hace falta volver a entrar a mitad de la jornada.
const SESSION_DURATION_SECONDS = 12 * 60 * 60;
const MS_PER_SECOND = 1000;

// Fijar el algoritmo impide que se acepte un token firmado con otro (o con «none»).
const JWT_ALGORITHM = 'HS256';

// El payload se valida en tiempo de ejecución: sub tiene que ser el id numérico
// del empleado, que viaja como texto.
const sessionPayloadSchema = z.object({
  sub: z
    .string()
    .regex(/^\d+$/)
    .transform(staffId => Number(staffId)),
});

// HttpOnly: el JavaScript de la página no puede leerla aunque haya un XSS.
// SameSite=Lax: otra web no puede hacer un POST con nuestra sesión (CSRF).
// Secure solo en producción, porque en local se sirve por http.
const SESSION_COOKIE_OPTIONS = {
  httpOnly: true,
  sameSite: 'lax',
  path: '/',
  secure: IS_PRODUCTION,
};

// sub va como texto porque así lo define el estándar de JWT (RFC 7519).
export function createSessionToken(staffId) {
  return jwt.sign({}, SESSION_SECRET, {
    algorithm: JWT_ALGORITHM,
    subject: String(staffId),
    expiresIn: SESSION_DURATION_SECONDS,
  });
}

// Una firma mala, un token caducado o un sub raro valen lo mismo: no hay sesión.
export function verifySessionToken(token) {
  try {
    const payload = jwt.verify(token, SESSION_SECRET, {
      algorithms: [JWT_ALGORITHM],
    });
    return sessionPayloadSchema.parse(payload).sub;
  } catch {
    return null;
  }
}

// Leemos la cabecera a mano para no añadir cookie-parser por una sola cookie.
export function readSessionCookie(request) {
  const cookieHeader = request.headers.cookie ?? '';
  const prefix = `${SESSION_COOKIE_NAME}=`;
  const sessionCookie = cookieHeader
    .split(';')
    .map(cookie => cookie.trim())
    .find(cookie => cookie.startsWith(prefix));

  return sessionCookie?.slice(prefix.length) || null;
}

export function setSessionCookie(response, token) {
  response.cookie(SESSION_COOKIE_NAME, token, {
    ...SESSION_COOKIE_OPTIONS,
    maxAge: SESSION_DURATION_SECONDS * MS_PER_SECOND,
  });
}

// El navegador solo la borra si coinciden el path y las demás opciones.
export function clearSessionCookie(response) {
  response.clearCookie(SESSION_COOKIE_NAME, SESSION_COOKIE_OPTIONS);
}
