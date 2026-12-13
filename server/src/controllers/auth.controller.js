import { login } from '../services/auth.service.js';
import { HTTP_NO_CONTENT } from '../utils/httpError.js';
import {
  clearSessionCookie,
  createSessionToken,
  setSessionCookie,
} from '../utils/session.js';

export async function postLogin(request, response) {
  const staff = await login(request.body);
  setSessionCookie(response, createSessionToken(staff.id));
  response.json(staff);
}

// El token no se puede invalidar en el servidor (no se guarda en ningún sitio):
// cerrar sesión es borrar la cookie del navegador.
export function postLogout(request, response) {
  clearSessionCookie(response);
  response.status(HTTP_NO_CONTENT).end();
}

export function getMe(request, response) {
  response.json(request.staff);
}
