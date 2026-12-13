import { prisma } from '../lib/prisma.js';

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

// status null significa todos los estados.
export async function findPackages({
  code,
  trackingNumber,
  text,
  status,
  limit,
}) {
  const conditions = buildSearchConditions({ code, trackingNumber, text });
  const where = {
    ...(status && { status }),
    ...(conditions.length > 0 && { OR: conditions }),
  };

  const foundPackages = await prisma.package.findMany({
    where,
    orderBy: { receivedAt: 'desc' },
    take: limit,
    omit: WITHOUT_SIGNATURE,
  });
  const signedPackageIds = await findSignedPackageIds(
    foundPackages.map(({ id }) => id),
  );

  return foundPackages.map(foundPackage => ({
    ...foundPackage,
    hasSignature: signedPackageIds.has(foundPackage.id),
  }));
}
