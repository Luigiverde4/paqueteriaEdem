import { prisma } from '../lib/prisma.js';

// Solo los campos que necesita request.staff: el passwordHash no sale nunca de aquí.
const STAFF_PUBLIC_FIELDS = { id: true, name: true, email: true };

// La usa el requireStaff provisional; el login añadirá aquí sus búsquedas.
export function findFirstActiveStaff() {
  return prisma.staff.findFirst({
    where: { isActive: true },
    orderBy: { id: 'asc' },
    select: STAFF_PUBLIC_FIELDS,
  });
}
