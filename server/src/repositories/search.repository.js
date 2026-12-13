import { prisma } from '../lib/prisma.js';
import { PAGE_ISOLATION_LEVEL } from '../utils/pagination.js';

// El listado no enseña la firma: no se leen sus bytes, solo si existe.
const WITHOUT_SIGNATURE = { signature: true };

// Recibe ya normalizados el código y el número de seguimiento (null si el texto no
// lo es) y el texto tal cual para buscarlo en el nombre y la empresa.
function buildSearchConditions({ code, trackingNumber, text }) {
  const conditions = [];
  if (code) {
    conditions.push({ code });
  }
  if (trackingNumber) {
    conditions.push({ trackingNumber });
  }
  if (text) {
    conditions.push(
      { recipientName: { contains: text, mode: 'insensitive' } },
      { recipientCompany: { contains: text, mode: 'insensitive' } },
    );
  }
  return conditions;
}

// Las firmas se comprueban en una sola consulta para todo el listado, en vez de
// una por paquete.
async function findSignedPackageIds(packageIds) {
  const signedPackages = await prisma.package.findMany({
    where: { id: { in: packageIds }, signature: { not: null } },
    select: { id: true },
  });
  return new Set(signedPackages.map(({ id }) => id));
}

// Los más recientes primero. El id desempata los que llegaron en el mismo
// instante: sin él, un paquete podría salir en dos páginas o en ninguna.
const SEARCH_ORDER = [{ receivedAt: 'desc' }, { id: 'desc' }];

// status null significa todos los estados. Devuelve los paquetes de la página y
// el total de los que coinciden, para que el cliente sepa cuántas páginas hay.
export async function findPackages({
  code,
  trackingNumber,
  text,
  status,
  skip,
  take,
}) {
  const conditions = buildSearchConditions({ code, trackingNumber, text });
  const where = {
    ...(status && { status }),
    ...(conditions.length > 0 && { OR: conditions }),
  };

  // En una transacción RepeatableRead para que la página y el total se lean del
  // mismo estado: con el aislamiento por defecto, un paquete registrado o
  // entregado entre las dos consultas haría que no cuadraran.
  const [foundPackages, total] = await prisma.$transaction(
    [
      prisma.package.findMany({
        where,
        orderBy: SEARCH_ORDER,
        skip,
        take,
        omit: WITHOUT_SIGNATURE,
      }),
      prisma.package.count({ where }),
    ],
    { isolationLevel: PAGE_ISOLATION_LEVEL },
  );
  const signedPackageIds = await findSignedPackageIds(
    foundPackages.map(({ id }) => id),
  );

  const items = foundPackages.map(foundPackage => ({
    ...foundPackage,
    hasSignature: signedPackageIds.has(foundPackage.id),
  }));
  return { items, total };
}
