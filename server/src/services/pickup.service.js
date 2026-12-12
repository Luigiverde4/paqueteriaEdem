import {
  ConflictError,
  NotFoundError,
  ValidationError,
} from '../domain/errors.js';
import { findPackageByCode } from '../repositories/packages.repository.js';
import {
  deliverPackage,
  findPackageWithEvents,
  findSignatureByCode,
} from '../repositories/pickup.repository.js';
import { normalizePackageCode } from '../utils/packageCode.js';

export const MAX_PICKED_UP_BY_NAME_LENGTH = 100;
// Una firma a mano alzada en PNG ocupa unas decenas de KB; 500 KB deja margen de
// sobra y queda por debajo del límite de express.json una vez pasada a base64.
export const MAX_SIGNATURE_BYTES = 500 * 1024;

const SIGNATURE_DATA_URL_PREFIX = 'data:image/png;base64,';
// Los 4 primeros bytes de cualquier PNG: comprobarlos evita guardar otra cosa
// disfrazada con la cabecera de data URL.
const PNG_MAGIC_BYTES = Buffer.from([0x89, 0x50, 0x4e, 0x47]);

const PACKAGE_NOT_FOUND_MESSAGE = 'No existe ningún paquete con ese código';

function requirePackageCode(value) {
  const code = normalizePackageCode(value);
  if (!code) {
    throw new NotFoundError(PACKAGE_NOT_FOUND_MESSAGE);
  }
  return code;
}

function toEventResponse({ id, type, createdAt, staff, details }) {
  return { id, type, createdAt, staffName: staff.name, details };
}

export async function getPackageByCode(rawCode) {
  const code = requirePackageCode(rawCode);
  const packageRecord = await findPackageWithEvents(code);

  if (!packageRecord) {
    throw new NotFoundError(PACKAGE_NOT_FOUND_MESSAGE);
  }

  const { events, ...packageFields } = packageRecord;
  return { ...packageFields, events: events.map(toEventResponse) };
}

function validatePickedUpByName(value) {
  const name = typeof value === 'string' ? value.trim() : '';

  if (!name) {
    throw new ValidationError('Indica el nombre de quien recoge el paquete');
  }
  if (name.length > MAX_PICKED_UP_BY_NAME_LENGTH) {
    throw new ValidationError(
      `El nombre no puede superar los ${MAX_PICKED_UP_BY_NAME_LENGTH} caracteres`,
    );
  }

  return name;
}

function decodeSignature(value) {
  if (
    typeof value !== 'string' ||
    !value.startsWith(SIGNATURE_DATA_URL_PREFIX)
  ) {
    throw new ValidationError('La firma tiene que ser una imagen PNG');
  }

  const signature = Buffer.from(
    value.slice(SIGNATURE_DATA_URL_PREFIX.length),
    'base64',
  );

  if (!signature.subarray(0, PNG_MAGIC_BYTES.length).equals(PNG_MAGIC_BYTES)) {
    throw new ValidationError('La firma tiene que ser una imagen PNG');
  }
  if (signature.length > MAX_SIGNATURE_BYTES) {
    throw new ValidationError('La firma es demasiado grande');
  }

  return signature;
}

export async function pickUpPackage(rawCode, data, staffId) {
  const code = requirePackageCode(rawCode);
  const pickedUpByName = validatePickedUpByName(data?.pickedUpByName);
  const signature = decodeSignature(data?.signature);

  const deliveredPackage = await deliverPackage({
    code,
    pickedUpByName,
    signature,
    staffId,
  });

  if (deliveredPackage) {
    return deliveredPackage;
  }

  // El repositorio no distingue por qué no ha entregado: lo averiguamos aquí.
  const existingPackage = await findPackageByCode(code);
  if (!existingPackage) {
    throw new NotFoundError(PACKAGE_NOT_FOUND_MESSAGE);
  }
  throw new ConflictError(
    'El paquete ya no está en almacén: se entregó o se devolvió antes',
  );
}

export async function getSignature(rawCode) {
  const code = requirePackageCode(rawCode);
  const packageRecord = await findSignatureByCode(code);

  if (!packageRecord?.signature) {
    throw new NotFoundError('Este paquete no tiene firma');
  }

  return packageRecord.signature;
}
