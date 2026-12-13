import { prisma } from '../lib/prisma.js';

// Con select solo las fechas: para contar no hace falta el resto del paquete, y
// así nunca se cargan las firmas.

export function countPackagesInStorage() {
  return prisma.package.count({ where: { status: 'IN_STORAGE' } });
}

export function findReceivedDatesBetween(start, end) {
  return prisma.package.findMany({
    where: { receivedAt: { gte: start, lt: end } },
    select: { receivedAt: true },
  });
}

export function findDeliveriesBetween(start, end) {
  return prisma.package.findMany({
    where: { deliveredAt: { gte: start, lt: end } },
    select: { receivedAt: true, deliveredAt: true },
  });
}
