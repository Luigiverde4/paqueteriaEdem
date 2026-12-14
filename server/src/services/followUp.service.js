import { ConflictError, NotFoundError } from '../domain/errors.js';
import {
  createNotificationEvent,
  findForgottenPackages,
  markPackageReturned,
} from '../repositories/followUp.repository.js';
import { findPackageByCode } from '../repositories/packages.repository.js';
import { normalizePackageCode } from '../utils/packageCode.js';
import { toSkipTake } from '../utils/pagination.js';

const MS_PER_DAY = 24 * 60 * 60 * 1000;

const PACKAGE_NOT_FOUND_MESSAGE = 'No existe ningún paquete con ese código';
const PACKAGE_NOT_IN_STORAGE_MESSAGE = 'El paquete ya no está en almacén';

// days, page y pageSize llegan ya validados por forgottenQuerySchema.
export async function listForgottenPackages({ days, page, pageSize }) {
  const pagination = { page, pageSize };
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

// El canal llega ya validado por notifySchema.
export async function notifyRecipient(rawCode, channel, staffId) {
  const code = parsePackageCode(rawCode);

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

// El motivo llega ya validado por returnSchema: un texto o null.
export async function returnPackage(rawCode, reason, staffId) {
  const code = parsePackageCode(rawCode);

  const returnedPackage = await markPackageReturned(code, reason, staffId);
  if (!returnedPackage) {
    throw await getUnavailablePackageError(code);
  }
  return returnedPackage;
}
