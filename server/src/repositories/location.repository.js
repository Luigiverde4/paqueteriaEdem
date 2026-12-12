import { EventType, PackageStatus } from '../../generated/prisma/index.js';
import { prisma } from '../lib/prisma.js';
import { recordEvent } from './events.repository.js';

// La firma no hace falta aquí: un paquete en almacén todavía no la tiene.
const WITHOUT_SIGNATURE = { signature: true };

// Devuelve null si el paquete no existe, ya no está en almacén u otra persona ha
// cambiado su ubicación a la vez. Si la ubicación no cambia, lo devuelve tal cual
// y no guarda un evento vacío en el historial.
export function updateLocation({ code, location, staffId }) {
  return prisma.$transaction(async transaction => {
    const currentPackage = await transaction.package.findUnique({
      where: { code },
      omit: WITHOUT_SIGNATURE,
    });

    if (currentPackage?.status !== PackageStatus.IN_STORAGE) {
      return null;
    }
    if (currentPackage.location === location) {
      return { ...currentPackage, hasSignature: false };
    }

    // Se vuelve a filtrar por estado y por la ubicación leída: si entre la lectura
    // y aquí alguien lo entrega o lo mueve, no se actualiza, y así el evento nunca
    // guarda un «from» que ya no era la ubicación real.
    const { count } = await transaction.package.updateMany({
      where: {
        code,
        status: PackageStatus.IN_STORAGE,
        location: currentPackage.location,
      },
      data: { location },
    });

    if (count === 0) {
      return null;
    }

    await recordEvent({
      transaction,
      packageId: currentPackage.id,
      staffId,
      type: EventType.LOCATION_CHANGED,
      details: { from: currentPackage.location, to: location },
    });

    const updatedPackage = await transaction.package.findUnique({
      where: { code },
      omit: WITHOUT_SIGNATURE,
    });

    return { ...updatedPackage, hasSignature: false };
  });
}
