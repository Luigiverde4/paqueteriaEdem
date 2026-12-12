import { ipKeyGenerator, rateLimit } from 'express-rate-limit';
import { EMAIL_MAX_LENGTH } from '../domain/authLimits.js';
import { normalizeEmail } from '../utils/normalize.js';

const LOGIN_WINDOW_MINUTES = 15;
const MS_PER_MINUTE = 60 * 1000;
const LOGIN_MAX_FAILED_ATTEMPTS = 5;

// Se cuenta por IP y email, no solo por IP: con Docker Desktop (Windows y macOS)
// o detrás de un proxy todas las peticiones llegan con la misma IP, y cinco
// fallos de cualquiera bloquearían a toda la recepción. Así se frena probar
// contraseñas contra una cuenta sin que un error al teclear el email de uno deje
// fuera a los demás. ipKeyGenerator agrupa las IPv6 de una misma red, que si no
// podrían cambiar de IP en cada intento.
//
// El limitador va antes de validar el login, así que el email llega tal cual: uno
// más largo que el máximo no puede ser de nadie y cuenta como si no hubiera email.
// Si entrara en la clave, cada email de 1 MB distinto sería una clave nueva en
// memoria y el límite no saltaría nunca.
function getLoginAttemptKey(request) {
  const email = normalizeEmail(request.body?.email);
  const emailKey =
    email !== null && email.length <= EMAIL_MAX_LENGTH ? email : '';
  return `${ipKeyGenerator(request.ip)}:${emailKey}`;
}

// Sin límite, se pueden probar contraseñas sin parar. Solo cuentan los intentos
// fallidos, para que recepción no se bloquee por entrar varias veces en el día.
// El contador vive en memoria y se reinicia al reiniciar el servidor.
export const loginRateLimit = rateLimit({
  windowMs: LOGIN_WINDOW_MINUTES * MS_PER_MINUTE,
  limit: LOGIN_MAX_FAILED_ATTEMPTS,
  skipSuccessfulRequests: true,
  keyGenerator: getLoginAttemptKey,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: {
    error: `Demasiados intentos fallidos. Espera ${LOGIN_WINDOW_MINUTES} minutos antes de volver a probar.`,
  },
});
