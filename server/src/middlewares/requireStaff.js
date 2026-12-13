import { getSessionStaff } from '../services/auth.service.js';
import { createHttpError, HTTP_UNAUTHORIZED } from '../utils/httpError.js';
import { readSessionCookie, verifySessionToken } from '../utils/session.js';

const NO_SESSION_MESSAGE = 'Inicia sesión para continuar';

// Deja en request.staff al empleado de la sesión, igual que hacía el provisional,
// así que los endpoints que lo usan no cambian. Sin cookie, con un token falso o
// caducado, o con el empleado dado de baja, responde 401.
export async function requireStaff(request, response, next) {
  const token = readSessionCookie(request);
  const staffId = token === null ? null : verifySessionToken(token);
  const staff = staffId === null ? null : await getSessionStaff(staffId);

  if (!staff) {
    throw createHttpError(HTTP_UNAUTHORIZED, NO_SESSION_MESSAGE);
  }

  request.staff = staff;
  next();
}
