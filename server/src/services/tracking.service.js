import { NotFoundError } from '../domain/errors.js';
import { findPublicPackagesByTrackingNumber } from '../repositories/tracking.repository.js';

// Los envíos de varios bultos comparten número de seguimiento. Con esto sobra para
// cualquier envío real y la respuesta de un endpoint público queda acotada.
const MAX_TRACKED_PACKAGES = 10;
const IN_STORAGE_STATUS = 'IN_STORAGE';

// El código solo sirve para recoger el paquete: si ya no está en almacén no hace
// falta enseñarlo y así no se da a nadie que no lo necesita.
function toPublicTracking(trackedPackage) {
  return {
    ...trackedPackage,
    code:
      trackedPackage.status === IN_STORAGE_STATUS ? trackedPackage.code : null,
  };
}

// El número llega ya normalizado y validado por trackingParamsSchema.
export async function findPackagesByTrackingNumber(trackingNumber) {
  const trackedPackages = await findPublicPackagesByTrackingNumber(
    trackingNumber,
    MAX_TRACKED_PACKAGES,
  );
  if (trackedPackages.length === 0) {
    throw new NotFoundError(
      'No hay ningún paquete con ese número de seguimiento',
    );
  }
  return trackedPackages.map(toPublicTracking);
}
