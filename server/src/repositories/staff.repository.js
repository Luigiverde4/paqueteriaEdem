import { prisma } from '../lib/prisma.js';

// Solo los campos que necesita request.staff: el passwordHash no sale de aquí
// salvo en findStaffCredentialsByEmail, que solo usa el login para comprobarlo.
const STAFF_PUBLIC_FIELDS = { id: true, name: true, email: true };

// Se busca también por isActive: un empleado dado de baja pierde el acceso en la
// siguiente petición aunque su sesión no haya caducado.
export function findActiveStaffById(id) {
  return prisma.staff.findFirst({
    where: { id, isActive: true },
    select: STAFF_PUBLIC_FIELDS,
  });
}

export function findStaffCredentialsByEmail(email) {
  return prisma.staff.findUnique({
    where: { email },
    select: { ...STAFF_PUBLIC_FIELDS, isActive: true, passwordHash: true },
  });
}
