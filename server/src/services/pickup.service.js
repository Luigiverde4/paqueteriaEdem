import { ConflictError, NotFoundError } from '../domain/errors.js';
import { findPackageByCode } from '../repositories/packages.repository.js';
import {
  deliverPackage,
  findPackageWithEvents,
  findSignatureByCode,
} from '../repositories/pickup.repository.js';
import { normalizePackageCode } from '../utils/packageCode.js';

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

// El nombre y la firma (ya como Buffer) llegan validados por pickupSchema.
export async function pickUpPackage(
  rawCode,
  { pickedUpByName, signature },
  staffId,
) {
  const code = requirePackageCode(rawCode);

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
