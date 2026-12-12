import { rateLimit } from 'express-rate-limit';

const LOGIN_WINDOW_MINUTES = 15;
const MS_PER_MINUTE = 60 * 1000;
const LOGIN_MAX_FAILED_ATTEMPTS = 5;

// Sin límite, se pueden probar contraseñas sin parar. Solo cuentan los intentos
// fallidos, para que recepción no se bloquee por entrar varias veces en el día.
// El contador vive en memoria y se reinicia al reiniciar el servidor; dentro de
// Docker todas las peticiones llegan con la misma IP, así que se comparte.
export const loginRateLimit = rateLimit({
  windowMs: LOGIN_WINDOW_MINUTES * MS_PER_MINUTE,
  limit: LOGIN_MAX_FAILED_ATTEMPTS,
  skipSuccessfulRequests: true,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: {
    error: `Demasiados intentos fallidos. Espera ${LOGIN_WINDOW_MINUTES} minutos antes de volver a probar.`,
  },
});
