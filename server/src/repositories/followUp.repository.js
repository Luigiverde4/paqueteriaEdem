import { prisma } from '../lib/prisma.js';
import { recordEvent } from './events.repository.js';

// Devuelve cada paquete sin events y con lastNotifiedAt y lastNotifiedChannel, para
// que el service no dependa de la forma en que Prisma devuelve las relaciones.
export async function findForgottenPackages(receivedBefore) {
  const forgottenPackages = await prisma.package.findMany({
    where: { status: 'IN_STORAGE', receivedAt: { lt: receivedBefore } },
    orderBy: { receivedAt: 'asc' },
    include: {
      events: {
        where: { type: 'NOTIFIED' },
        orderBy: { createdAt: 'desc' },
        take: 1,
        select: { createdAt: true, details: true },
      },
    },
  });

  return forgottenPackages.map(({ events, ...packageFields }) => ({
    ...packageFields,
    lastNotifiedAt: events[0]?.createdAt ?? null,
    lastNotifiedChannel: events[0]?.details?.channel ?? null,
  }));
}

// Devuelve null si el paquete no existe o ya no está en almacén: el service decide
// cuál de los dos casos es. Devuelve el evento con la forma del contrato de la API.
export function createNotificationEvent(code, channel, staffId) {
  return prisma.$transaction(async transaction => {
    const storedPackage = await transaction.package.findFirst({
      where: { code, status: 'IN_STORAGE' },
      select: { id: true },
    });
    if (!storedPackage) {
      return null;
    }

    const { id } = await recordEvent({
      transaction,
      packageId: storedPackage.id,
      staffId,
      type: 'NOTIFIED',
      details: { channel },
    });
    const { type, createdAt, details, staff } =
      await transaction.packageEvent.findUnique({
        where: { id },
        include: { staff: { select: { name: true } } },
      });
    return { id, type, createdAt, staffName: staff.name, details };
  });
}

// Filtrar por estado en el propio update evita que dos personas actúen a la vez
// sobre el mismo paquete: solo una de las dos cambia la fila. Devuelve null si no
// existe o ya no está en almacén.
export function markPackageReturned(code, reason, staffId) {
  return prisma.$transaction(async transaction => {
    const { count } = await transaction.package.updateMany({
      where: { code, status: 'IN_STORAGE' },
      data: { status: 'RETURNED' },
    });
    if (count === 0) {
      return null;
    }

    const returnedPackage = await transaction.package.findUnique({
      where: { code },
    });
    await recordEvent({
      transaction,
      packageId: returnedPackage.id,
      staffId,
      type: 'RETURNED',
      details: { reason },
    });
    return returnedPackage;
  });
}
