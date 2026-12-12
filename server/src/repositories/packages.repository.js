import { prisma } from '../lib/prisma.js';
import { recordEvent } from './events.repository.js';

// Código de Prisma para una restricción @unique incumplida.
const PRISMA_UNIQUE_CONSTRAINT_ERROR = 'P2002';

// Compartida por el registro, la recogida, la ficha y los olvidados: devuelve null
// si no existe y es el service quien decide si eso es un 404 o un 409.
export function findPackageByCode(code) {
  return prisma.package.findUnique({ where: { code } });
}

// Devuelve null si el código ya existe (el único campo @unique del paquete), para
// que el service genere otro sin conocer los códigos de error de Prisma.
export async function createPackageWithEvent(packageData, staffId) {
  try {
    return await prisma.$transaction(async transaction => {
      const createdPackage = await transaction.package.create({
        data: packageData,
      });
      await recordEvent({
        transaction,
        packageId: createdPackage.id,
        staffId,
        type: 'RECEIVED',
        details: { location: createdPackage.location },
      });
      return createdPackage;
    });
  } catch (error) {
    if (error.code === PRISMA_UNIQUE_CONSTRAINT_ERROR) {
      return null;
    }
    throw error;
  }
}

// Devuelve cuántas filas ha cambiado (0 si el código no existe). No guarda evento:
// imprimir la etiqueta no cambia el estado del paquete.
export async function markLabelPrinted(code) {
  const { count } = await prisma.package.updateMany({
    where: { code },
    data: { labelPrintedAt: new Date() },
  });
  return count;
}
