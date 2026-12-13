import { prisma } from '../lib/prisma.js';

// Solo los que siguen en almacén: un paquete entregado o devuelto ya no está en la
// estantería y su etiqueta no sirve de nada. Los más antiguos primero, porque son
// los que llevan más tiempo sin poder encontrarse por su código.
export function findPendingLabelPackages() {
  return prisma.package.findMany({
    where: { status: 'IN_STORAGE', labelPrintedAt: null },
    orderBy: { receivedAt: 'asc' },
    omit: { signature: true },
  });
}
