import {
  ConflictError,
  NotFoundError,
  ValidationError,
} from '../domain/errors.js';
import {
  createNotificationEvent,
  findForgottenPackages,
  markPackageReturned,
} from '../repositories/followUp.repository.js';
import { findPackageByCode } from '../repositories/packages.repository.js';
import { normalizePackageCode } from '../utils/packageCode.js';
import { parsePagination, toSkipTake } from '../utils/pagination.js';

// A la espera de lo que diga recepción (propuesta, sección 15): mientras tanto, un
// paquete está olvidado si lleva más de una semana en almacén.
const FORGOTTEN_AFTER_DAYS = 7;
const MIN_FORGOTTEN_DAYS = 1;
const MAX_FORGOTTEN_DAYS = 365;
const MS_PER_DAY = 24 * 60 * 60 * 1000;
const NOTIFICATION_CHANNELS = [
  'whatsapp',
  'email',
  'phone',
  'in_person',
  'other',
];
const RETURN_REASON_MAX_LENGTH = 200;

const PACKAGE_NOT_FOUND_MESSAGE = 'No existe ningún paquete con ese código';
const PACKAGE_NOT_IN_STORAGE_MESSAGE = 'El paquete ya no está en almacén';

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

export async function listForgottenPackages({ days: rawDays, page, pageSize }) {
  const days = parseForgottenDays(rawDays);
  const pagination = parsePagination({ page, pageSize });
  // un único instante para el filtro y para los días, así ambos cuadran
  const now = Date.now();
  const receivedBefore = new Date(now - days * MS_PER_DAY);
  const { items, total } = await findForgottenPackages(
    receivedBefore,
    toSkipTake(pagination),
  );

  const itemsWithDays = items.map(forgottenPackage => ({
    ...forgottenPackage,
    daysInStorage: Math.floor(
      (now - forgottenPackage.receivedAt.getTime()) / MS_PER_DAY,
    ),
  }));
  return { items: itemsWithDays, total, ...pagination };
}

// Un código con formato no válido no puede existir, así que es un 404 como el resto.
function parsePackageCode(rawCode) {
  const code = normalizePackageCode(rawCode);
  if (code === null) {
    throw new NotFoundError(PACKAGE_NOT_FOUND_MESSAGE);
  }
  return code;
}

// El repositorio devuelve null tanto si el paquete no existe como si ya no está en
// almacén; aquí se distinguen para responder 404 o 409.
async function getUnavailablePackageError(code) {
  const existingPackage = await findPackageByCode(code);
  return existingPackage
    ? new ConflictError(PACKAGE_NOT_IN_STORAGE_MESSAGE)
    : new NotFoundError(PACKAGE_NOT_FOUND_MESSAGE);
}

export async function notifyRecipient(rawCode, channel, staffId) {
  const code = parsePackageCode(rawCode);
  if (!NOTIFICATION_CHANNELS.includes(channel)) {
    throw new ValidationError('El canal del aviso no es válido');
  }

  const notificationEvent = await createNotificationEvent(
    code,
    channel,
    staffId,
  );
  if (!notificationEvent) {
    throw await getUnavailablePackageError(code);
  }
  return notificationEvent;
}

// El motivo es opcional: si llega vacío o solo con espacios se guarda null.
function parseReturnReason(rawReason) {
  if (rawReason === undefined || rawReason === null) {
    return null;
  }
  if (typeof rawReason !== 'string') {
    throw new ValidationError('El motivo tiene que ser un texto');
  }

  const reason = rawReason.trim();
  if (reason.length > RETURN_REASON_MAX_LENGTH) {
    throw new ValidationError(
      `El motivo no puede tener más de ${RETURN_REASON_MAX_LENGTH} caracteres`,
    );
  }
  return reason === '' ? null : reason;
}

export async function returnPackage(rawCode, rawReason, staffId) {
  const code = parsePackageCode(rawCode);
  const reason = parseReturnReason(rawReason);

  const returnedPackage = await markPackageReturned(code, reason, staffId);
  if (!returnedPackage) {
    throw await getUnavailablePackageError(code);
  }
  return returnedPackage;
}
