import { ConflictError, NotFoundError } from '../domain/errors.js';
import { PackageStatus } from '../../generated/prisma/index.js';
import { updateLocation } from '../repositories/location.repository.js';
import { findPackageByCode } from '../repositories/packages.repository.js';
import { normalizePackageCode } from '../utils/packageCode.js';

const PACKAGE_NOT_FOUND_MESSAGE = 'No existe ningún paquete con ese código';

// La ubicación llega ya validada por changeLocationSchema.
export async function changeLocation(rawCode, location, staffId) {
  const code = normalizePackageCode(rawCode);
  if (!code) {
    throw new NotFoundError(PACKAGE_NOT_FOUND_MESSAGE);
  }

  const updatedPackage = await updateLocation({ code, location, staffId });
  if (updatedPackage) {
    return updatedPackage;
  }

  // El repositorio no distingue por qué no ha podido: lo averiguamos aquí.
  const existingPackage = await findPackageByCode(code);
  if (!existingPackage) {
    throw new NotFoundError(PACKAGE_NOT_FOUND_MESSAGE);
  }
  if (existingPackage.status === PackageStatus.IN_STORAGE) {
    throw new ConflictError(
      'Otra persona acaba de cambiar la ubicación de este paquete. Revisa la ficha y vuelve a intentarlo',
    );
  }
  throw new ConflictError(
    'Solo se puede cambiar la ubicación de un paquete que está en almacén',
  );
}
