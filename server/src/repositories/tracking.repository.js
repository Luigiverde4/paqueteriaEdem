import { prisma } from '../lib/prisma.js';

// Solo se leen estos campos: así el nombre y la ubicación no pueden salir en la
// consulta pública aunque alguien toque el service o el controller.
const PUBLIC_TRACKING_FIELDS = { code: true, status: true, receivedAt: true };

export function findPublicPackagesByTrackingNumber(trackingNumber, limit) {
  return prisma.package.findMany({
    where: { trackingNumber },
    orderBy: { receivedAt: 'desc' },
    take: limit,
    select: PUBLIC_TRACKING_FIELDS,
  });
}
