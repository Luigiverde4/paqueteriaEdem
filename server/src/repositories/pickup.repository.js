import { EventType, PackageStatus } from '../../generated/prisma/index.js';
import { prisma } from '../lib/prisma.js';
import { recordEvent } from './events.repository.js';

// Del más antiguo al más reciente, que es como se lee la historia de un paquete.
const EVENTS_WITH_STAFF_NAME = {
  orderBy: { createdAt: 'asc' },
  include: { staff: { select: { name: true } } },
};

// La firma puede ocupar cientos de KB y los JSON del paquete no la devuelven:
// no se lee de la BBDD y se indica con hasSignature.
const WITHOUT_SIGNATURE = { signature: true };

async function hasSignature(code) {
  const signedCount = await prisma.package.count({
    where: { code, signature: { not: null } },
  });
  return signedCount > 0;
}

export async function findPackageWithEvents(code) {
  const [packageRecord, isSigned] = await Promise.all([
    prisma.package.findUnique({
      where: { code },
      omit: WITHOUT_SIGNATURE,
      include: { events: EVENTS_WITH_STAFF_NAME },
    }),
    hasSignature(code),
  ]);

  return packageRecord && { ...packageRecord, hasSignature: isSigned };
}

// Devuelve null si el paquete no existe o ya no está en almacén. Filtrar por estado
// en el propio update hace que, si dos personas entregan el mismo paquete a la vez,
// solo una lo consiga: la otra no actualiza ninguna fila.
export function deliverPackage({ code, pickedUpByName, signature, staffId }) {
  return prisma.$transaction(async transaction => {
    const { count } = await transaction.package.updateMany({
      where: { code, status: PackageStatus.IN_STORAGE },
      data: {
        status: PackageStatus.DELIVERED,
        deliveredAt: new Date(),
        pickedUpByName,
        signature,
      },
    });

    if (count === 0) {
      return null;
    }

    const deliveredPackage = await transaction.package.findUnique({
      where: { code },
      omit: WITHOUT_SIGNATURE,
    });

    await recordEvent({
      transaction,
      packageId: deliveredPackage.id,
      staffId,
      type: EventType.DELIVERED,
      details: { pickedUpByName },
    });

    return { ...deliveredPackage, hasSignature: true };
  });
}

// Solo la firma: es el único campo que no sale nunca en los JSON del paquete.
export function findSignatureByCode(code) {
  return prisma.package.findUnique({
    where: { code },
    select: { signature: true },
  });
}
