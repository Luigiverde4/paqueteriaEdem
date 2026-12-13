import { prisma } from '../lib/prisma.js';
import { recordEvent } from './events.repository.js';
import { PAGE_ISOLATION_LEVEL } from '../utils/pagination.js';

// Los más antiguos primero. El id desempata los que llegaron en el mismo
// instante: sin él, un paquete podría salir en dos páginas o en ninguna.
const FORGOTTEN_ORDER = [{ receivedAt: 'asc' }, { id: 'asc' }];

// Devuelve los paquetes de la página, cada uno sin events y con lastNotifiedAt y
// lastNotifiedChannel, para que el service no dependa de la forma en que Prisma
// devuelve las relaciones, y el total de olvidados para calcular las páginas.
export async function findForgottenPackages(receivedBefore, { skip, take }) {
  const where = { status: 'IN_STORAGE', receivedAt: { lt: receivedBefore } };

  // En una transacción RepeatableRead para que la página y el total se lean del
  // mismo estado: con el aislamiento por defecto, un paquete registrado o
  // entregado entre las dos consultas haría que no cuadraran.
  const [forgottenPackages, total] = await prisma.$transaction(
    [
      prisma.package.findMany({
        where,
        orderBy: FORGOTTEN_ORDER,
        skip,
        take,
        // en almacén todavía no hay firma: no hace falta leer la columna
        omit: { signature: true },
        include: {
          events: {
            where: { type: 'NOTIFIED' },
            orderBy: { createdAt: 'desc' },
            take: 1,
            select: { createdAt: true, details: true },
          },
        },
      }),
      prisma.package.count({ where }),
    ],
    { isolationLevel: PAGE_ISOLATION_LEVEL },
  );

  const items = forgottenPackages.map(({ events, ...packageFields }) => ({
    ...packageFields,
    lastNotifiedAt: events[0]?.createdAt ?? null,
    lastNotifiedChannel: events[0]?.details?.channel ?? null,
  }));
  return { items, total };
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
