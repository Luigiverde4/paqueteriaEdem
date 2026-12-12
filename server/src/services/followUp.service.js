import { ValidationError } from '../domain/errors.js';
import { findForgottenPackages } from '../repositories/followUp.repository.js';

// A la espera de lo que diga recepción (propuesta, sección 15): mientras tanto, un
// paquete está olvidado si lleva más de una semana en almacén.
const FORGOTTEN_AFTER_DAYS = 7;
const MIN_FORGOTTEN_DAYS = 1;
const MAX_FORGOTTEN_DAYS = 365;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

// El plazo llega de la query como texto; sin plazo se usa el de por defecto.
function parseForgottenDays(rawDays) {
  if (rawDays === undefined || rawDays === '') {
    return FORGOTTEN_AFTER_DAYS;
  }

  const days = Number(rawDays);
  const isValid =
    Number.isInteger(days) &&
    days >= MIN_FORGOTTEN_DAYS &&
    days <= MAX_FORGOTTEN_DAYS;

  if (!isValid) {
    throw new ValidationError(
      `El plazo tiene que ser un número entero de días entre ${MIN_FORGOTTEN_DAYS} y ${MAX_FORGOTTEN_DAYS}`,
    );
  }
  return days;
}

export async function listForgottenPackages(rawDays) {
  const days = parseForgottenDays(rawDays);
  // un único instante para el filtro y para los días, así ambos cuadran
  const now = Date.now();
  const receivedBefore = new Date(now - days * MS_PER_DAY);
  const forgottenPackages = await findForgottenPackages(receivedBefore);

  return forgottenPackages.map(forgottenPackage => ({
    ...forgottenPackage,
    daysInStorage: Math.floor(
      (now - forgottenPackage.receivedAt.getTime()) / MS_PER_DAY,
    ),
  }));
}
