import { ipKeyGenerator, rateLimit } from 'express-rate-limit';
import { HTTP_NOT_FOUND } from '../utils/httpError.js';

const TRACKING_WINDOW_MINUTES = 15;
const MS_PER_MINUTE = 60 * 1000;
const TRACKING_WINDOW_MS = TRACKING_WINDOW_MINUTES * MS_PER_MINUTE;
// Un destinatario que se equivoca al escribir el número falla un par de veces;
// probar números en serie falla casi siempre. Es por IP y en el edificio muchos
// usuarios pueden compartirla, así que se deja margen para varios despistes.
const TRACKING_MAX_FAILED_LOOKUPS_PER_IP = 20;
const TOO_MANY_LOOKUPS_MESSAGE = `Demasiadas consultas sin resultado. Espera ${TRACKING_WINDOW_MINUTES} minutos antes de volver a probar.`;

// Solo gasta intentos un número que no existe (404): es lo que deja quien prueba
// números en serie. Una consulta que encuentra el paquete, un número mal formado
// (400) o un error del servidor no cuentan.
function isNotFailedLookup(request, response) {
  return response.statusCode !== HTTP_NOT_FOUND;
}

// ipKeyGenerator agrupa las IPv6 de una misma red, que si no podrían cambiar de
// IP en cada intento.
function getIpKey(request) {
  return ipKeyGenerator(request.ip);
}

// La consulta es pública y cada acierto devuelve el código con el que se recoge
// el paquete. Sin límite, se podrían recorrer los números de seguimiento de un
// transportista y reunir los códigos de todo lo que hay en recepción. El contador
// vive en memoria y se reinicia al reiniciar el servidor.
//
// Si varios clientes comparten IP (Docker Desktop en desarrollo o la salida a
// internet del edificio), cualquiera de ellos puede agotar el límite de todos: el
// servidor no tiene forma de distinguirlos. Se acepta porque solo retrasa la
// consulta 15 minutos y el código se puede pedir igualmente en recepción.
export const trackingRateLimit = rateLimit({
  windowMs: TRACKING_WINDOW_MS,
  limit: TRACKING_MAX_FAILED_LOOKUPS_PER_IP,
  skipSuccessfulRequests: true,
  requestWasSuccessful: isNotFailedLookup,
  keyGenerator: getIpKey,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { error: TOO_MANY_LOOKUPS_MESSAGE },
});
