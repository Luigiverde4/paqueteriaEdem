import { prisma } from '../lib/prisma.js';
import { HTTP_INTERNAL_SERVER_ERROR } from '../utils/httpError.js';

// Provisional hasta el hito de login (LOG-7): usa siempre el primer empleado activo,
// para que los endpoints de recepción funcionen y sus eventos guarden un staffId
// válido. El login lo sustituye manteniendo request.staff, así que nada más cambia.
export async function requireStaff(request, response, next) {
  const staff = await prisma.staff.findFirst({
    where: { isActive: true },
    orderBy: { id: 'asc' },
    select: { id: true, name: true, email: true },
  });

  // Se responde aquí y no con createHttpError porque errorHandler oculta el
  // mensaje de los 5xx, y este tiene que decir cómo arreglarlo.
  if (!staff) {
    response
      .status(HTTP_INTERNAL_SERVER_ERROR)
      .json({ error: 'No hay ningún empleado activo. Ejecuta make db-seed.' });
    return;
  }

  request.staff = staff;
  next();
}
