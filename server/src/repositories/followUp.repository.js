import { prisma } from '../lib/prisma.js';

// Devuelve cada paquete sin events y con lastNotifiedAt, para que el service no
// dependa de la forma en que Prisma devuelve las relaciones.
export async function findForgottenPackages(receivedBefore) {
  const forgottenPackages = await prisma.package.findMany({
    where: { status: 'IN_STORAGE', receivedAt: { lt: receivedBefore } },
    orderBy: { receivedAt: 'asc' },
    include: {
      events: {
        where: { type: 'NOTIFIED' },
        orderBy: { createdAt: 'desc' },
        take: 1,
        select: { createdAt: true },
      },
    },
  });

  return forgottenPackages.map(({ events, ...packageFields }) => ({
    ...packageFields,
    lastNotifiedAt: events[0]?.createdAt ?? null,
  }));
}
