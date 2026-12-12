import { ipKeyGenerator, rateLimit } from 'express-rate-limit';

const LOGIN_WINDOW_MINUTES = 15;
const MS_PER_MINUTE = 60 * 1000;
const LOGIN_MAX_FAILED_ATTEMPTS = 5;

// Se cuenta por IP y email, no solo por IP: dentro de Docker todas las peticiones
// llegan con la misma IP, y cinco fallos de cualquiera bloquearían a toda la
// recepción. Así se frena probar contraseñas contra una cuenta sin que un error
// al teclear el email de uno deje fuera a los demás. ipKeyGenerator agrupa las
// IPv6 de una misma red, que si no podrían cambiar de IP en cada intento.
function getLoginAttemptKey(request) {
  const { email } = request.body ?? {};
  const normalizedEmail =
    typeof email === 'string' ? email.trim().toLowerCase() : '';
  return `${ipKeyGenerator(request.ip)}:${normalizedEmail}`;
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
