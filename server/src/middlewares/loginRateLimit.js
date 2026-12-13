import { rateLimit } from 'express-rate-limit';

const LOGIN_WINDOW_MINUTES = 15;
const MS_PER_MINUTE = 60 * 1000;
const LOGIN_WINDOW_MS = LOGIN_WINDOW_MINUTES * MS_PER_MINUTE;
// Por IP, y los ordenadores de recepción pueden salir todos por la misma: se deja
// margen para que varios empleados se equivoquen de contraseña en el mismo turno
// sin bloquearse entre ellos. A quien prueba contraseñas en serie le sigue
// limitando a unas pocas decenas por hora.
const LOGIN_MAX_FAILED_ATTEMPTS_PER_IP = 10;
const TOO_MANY_ATTEMPTS_MESSAGE = `Demasiados intentos fallidos. Espera ${LOGIN_WINDOW_MINUTES} minutos antes de volver a probar.`;

// Sin límite se podrían probar contraseñas sin parar, y cada intento ejecuta
// argon2, que es caro a propósito: también serviría para saturar el servidor.
// Solo gastan intentos los fallidos, para que entrar bien no acerque al bloqueo.
// El contador vive en memoria y se reinicia al reiniciar el servidor.
export const loginRateLimit = rateLimit({
  windowMs: LOGIN_WINDOW_MS,
  limit: LOGIN_MAX_FAILED_ATTEMPTS_PER_IP,
  skipSuccessfulRequests: true,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { error: TOO_MANY_ATTEMPTS_MESSAGE },
});
