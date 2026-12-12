import { prisma } from '../lib/prisma.js';

// Compartida por el registro, la recogida, la ficha y los olvidados: devuelve null
// si no existe y es el service quien decide si eso es un 404 o un 409.
export function findPackageByCode(code) {
  return prisma.package.findUnique({ where: { code } });
}
