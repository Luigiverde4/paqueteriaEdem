import { ipKeyGenerator, rateLimit } from 'express-rate-limit';
import { EMAIL_MAX_LENGTH } from '../domain/authLimits.js';
import { parseLoginCredentials } from '../services/auth.service.js';
import { HTTP_UNAUTHORIZED } from '../utils/httpError.js';

const LOGIN_WINDOW_MINUTES = 15;
const MS_PER_MINUTE = 60 * 1000;
const LOGIN_WINDOW_MS = LOGIN_WINDOW_MINUTES * MS_PER_MINUTE;
const LOGIN_MAX_FAILED_ATTEMPTS_PER_ACCOUNT = 5;
// Bastante más alto que el de una cuenta, para que varios empleados que se
// equivocan desde la misma oficina no se bloqueen entre sí, pero lo bastante bajo
// para que probar una contraseña contra cientos de emails no salga a cuenta.
const LOGIN_MAX_FAILED_ATTEMPTS_PER_IP = 20;
const TOO_MANY_ATTEMPTS_MESSAGE = `Demasiados intentos fallidos. Espera ${LOGIN_WINDOW_MINUTES} minutos antes de volver a probar.`;

// Una petición sin email o sin contraseña responde 400 sin consultar la BBDD:
// no prueba ninguna contraseña, así que no gasta intentos ni crea claves en
// memoria. Si contara, cualquiera podría bloquear una cuenta sin esfuerzo.
function isMalformedLogin(request) {
  return parseLoginCredentials(request.body) === null;
}

// Solo gasta intentos una contraseña mala (401). Ni los logins correctos, ni los
// errores del servidor, ni los propios 429 del límite cuentan como fallo.
function isNotFailedLogin(request, response) {
  return response.statusCode !== HTTP_UNAUTHORIZED;
}

// ipKeyGenerator agrupa las IPv6 de una misma red, que si no podrían cambiar de
// IP en cada intento.
function getIpKey(request) {
  return ipKeyGenerator(request.ip);
}

// Se cuenta por IP y email, no solo por IP: con Docker Desktop (Windows y macOS)
// todas las peticiones llegan con la misma IP, y cinco fallos de cualquiera
// bloquearían a toda la recepción. Un email más largo que el máximo no puede ser
// de nadie y comparte la clave de la IP sin email.
function getAccountKey(request) {
  const { email } = parseLoginCredentials(request.body);
  const emailKey = email.length <= EMAIL_MAX_LENGTH ? email : '';
  return `${getIpKey(request)}:${emailKey}`;
}

function createLoginLimiter({ limit, keyGenerator }) {
  return rateLimit({
    windowMs: LOGIN_WINDOW_MS,
    limit,
    skip: isMalformedLogin,
    skipSuccessfulRequests: true,
    requestWasSuccessful: isNotFailedLogin,
    keyGenerator,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { error: TOO_MANY_ATTEMPTS_MESSAGE },
  });
}

// Sin límite, se pueden probar contraseñas sin parar. El contador vive en memoria
// y se reinicia al reiniciar el servidor.
//
// El límite por IP frena a quien prueba una contraseña contra muchos emails, y va
// primero para acotar la memoria: una IP bloqueada ya no llega al límite por
// cuenta, así que no puede crear más de unas pocas claves de IP y email por
// ventana, por muchos emails distintos que pruebe.
//
// Si varios clientes comparten IP (Docker Desktop en desarrollo), un atacante en
// esa misma red sí puede agotar el límite de todos: el servidor no tiene forma de
// distinguirlos. En producción cada cliente llega con su IP real.
export const loginRateLimit = [
  createLoginLimiter({
    limit: LOGIN_MAX_FAILED_ATTEMPTS_PER_IP,
    keyGenerator: getIpKey,
  }),
  createLoginLimiter({
    limit: LOGIN_MAX_FAILED_ATTEMPTS_PER_ACCOUNT,
    keyGenerator: getAccountKey,
  }),
];
