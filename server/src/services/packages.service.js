import { NotFoundError } from '../domain/errors.js';
import {
  createPackageWithEvent,
  markLabelPrinted,
} from '../repositories/packages.repository.js';
import {
  generatePackageCode,
  normalizePackageCode,
} from '../utils/packageCode.js';

// Hay 31^4 códigos posibles y no se reutilizan (son únicos en todo el histórico):
// repetir uno cinco veces seguidas solo pasaría con cientos de miles de paquetes
// registrados. Si ocurre, es un fallo interno y no algo que arregle el usuario.
const MAX_CODE_GENERATION_ATTEMPTS = 5;

// packageData llega ya validado por registerPackageSchema, solo con los campos
// conocidos: el cuerpo no puede fijar el código, el estado ni las fechas.
export async function createPackage(packageData, staffId) {
  for (let attempt = 1; attempt <= MAX_CODE_GENERATION_ATTEMPTS; attempt++) {
    const createdPackage = await createPackageWithEvent(
      { ...packageData, code: generatePackageCode() },
      staffId,
    );
    if (createdPackage) {
      return createdPackage;
    }
  }

  throw new Error(
    `No se ha generado un código libre en ${MAX_CODE_GENERATION_ATTEMPTS} intentos`,
  );
}

// Un código con formato no válido no puede existir, así que también es un 404.
export async function markPackageLabelPrinted(rawCode) {
  const code = normalizePackageCode(rawCode);
  const updatedCount = code === null ? 0 : await markLabelPrinted(code);

  if (updatedCount === 0) {
    throw new NotFoundError('No existe ningún paquete con ese código');
  }
}
