import {
  CARRIER_MAX_LENGTH,
  DESCRIPTION_MAX_LENGTH,
  LOCATION_MAX_LENGTH,
  RECIPIENT_COMPANY_MAX_LENGTH,
  RECIPIENT_NAME_MAX_LENGTH,
  TRACKING_NUMBER_MAX_LENGTH,
} from '../domain/packageLimits.js';
import { NotFoundError, ValidationError } from '../domain/errors.js';
import {
  createPackageWithEvent,
  markLabelPrinted,
} from '../repositories/packages.repository.js';
import { normalizeTrackingNumber } from '../utils/normalize.js';
import {
  generatePackageCode,
  normalizePackageCode,
} from '../utils/packageCode.js';

// Hay 31^4 códigos posibles y no se reutilizan (son únicos en todo el histórico):
// repetir uno cinco veces seguidas solo pasaría con cientos de miles de paquetes
// registrados. Si ocurre, es un fallo interno y no algo que arregle el usuario.
const MAX_CODE_GENERATION_ATTEMPTS = 5;

// Nombre visible de cada campo en los mensajes de error, que lee recepción. Lleva
// el artículo y el género para que concuerde «obligatorio» u «obligatoria».
const FIELD_LABELS = {
  recipientName: { label: 'El destinatario', isFeminine: false },
  recipientCompany: { label: 'La empresa', isFeminine: true },
  carrier: { label: 'El transportista', isFeminine: false },
  trackingNumber: { label: 'El número de seguimiento', isFeminine: false },
  location: { label: 'La ubicación', isFeminine: true },
  description: { label: 'La descripción', isFeminine: true },
};

// El número de seguimiento se normaliza antes de medirlo, porque es así como se
// guarda y como se compara en la consulta pública.
const REGISTRATION_RULES = {
  recipientName: { isRequired: true, maxLength: RECIPIENT_NAME_MAX_LENGTH },
  recipientCompany: {
    isRequired: false,
    maxLength: RECIPIENT_COMPANY_MAX_LENGTH,
  },
  carrier: { isRequired: true, maxLength: CARRIER_MAX_LENGTH },
  trackingNumber: {
    isRequired: false,
    maxLength: TRACKING_NUMBER_MAX_LENGTH,
    normalize: normalizeTrackingNumber,
  },
  location: { isRequired: true, maxLength: LOCATION_MAX_LENGTH },
  description: { isRequired: false, maxLength: DESCRIPTION_MAX_LENGTH },
};

// Un campo vacío o solo con espacios cuenta como no enviado, para que un opcional
// se guarde como null y no como cadena vacía.
function readTextField(body, field) {
  const value = body[field];
  if (value === undefined || value === null) {
    return null;
  }

  if (typeof value !== 'string') {
    throw new ValidationError(
      `${FIELD_LABELS[field].label} tiene que ser un texto`,
    );
  }

  const trimmed = value.trim();
  return trimmed === '' ? null : trimmed;
}

function validateField(body, field) {
  const { isRequired, maxLength, normalize } = REGISTRATION_RULES[field];
  const { label, isFeminine } = FIELD_LABELS[field];
  const text = readTextField(body, field);
  const value = text === null || !normalize ? text : normalize(text);

  if (value === null) {
    if (isRequired) {
      const requiredWord = isFeminine ? 'obligatoria' : 'obligatorio';
      throw new ValidationError(`${label} es ${requiredWord}`);
    }
    return null;
  }

  if (value.length > maxLength) {
    throw new ValidationError(
      `${label} no puede tener más de ${maxLength} caracteres`,
    );
  }

  return value;
}

// Solo se copian los campos conocidos: así el cuerpo no puede fijar el código,
// el estado ni las fechas del paquete.
function validateRegistration(input) {
  const body = input ?? {};
  return Object.fromEntries(
    Object.keys(REGISTRATION_RULES).map(field => [
      field,
      validateField(body, field),
    ]),
  );
}

export async function createPackage(input, staffId) {
  const packageData = validateRegistration(input);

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
