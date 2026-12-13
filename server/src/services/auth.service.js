import { EMAIL_MAX_LENGTH, PASSWORD_MAX_LENGTH } from '../domain/authLimits.js';
import { UnauthorizedError, ValidationError } from '../domain/errors.js';
import {
  findActiveStaffById,
  findStaffCredentialsByEmail,
} from '../repositories/staff.repository.js';
import { normalizeEmail } from '../utils/normalize.js';
import { hashPassword, verifyPassword } from '../utils/password.js';

const INVALID_CREDENTIALS_MESSAGE = 'Email o contraseña incorrectos';

// Hash de una contraseña que no tiene nadie. Si el email no existe se verifica
// contra este, para que el login tarde lo mismo exista o no: si no, el tiempo de
// respuesta delataría qué emails son de un empleado.
const DUMMY_PASSWORD_HASH = await hashPassword('dummy-password-for-timing');

function readCredentials(input) {
  const { email, password } = input ?? {};
  const normalizedEmail = normalizeEmail(email);

  if (normalizedEmail === null || typeof password !== 'string' || !password) {
    throw new ValidationError('El email y la contraseña son obligatorios');
  }

  return { email: normalizedEmail, password };
}

// Un email o una contraseña más largos que el máximo no pueden ser de ningún
// empleado: se rechazan sin consultar la BBDD ni ejecutar argon2, que con megas
// de texto sería caro.
function isWithinLengthLimits({ email, password }) {
  return (
    email.length <= EMAIL_MAX_LENGTH && password.length <= PASSWORD_MAX_LENGTH
  );
}

// Cualquier fallo (email que no existe, empleado de baja o contraseña mala) da el
// mismo error, para no revelar qué parte es la que falla.
export async function login(input) {
  const credentials = readCredentials(input);
  if (!isWithinLengthLimits(credentials)) {
    throw new UnauthorizedError(INVALID_CREDENTIALS_MESSAGE);
  }

  const { email, password } = credentials;
  const staff = await findStaffCredentialsByEmail(email);
  const isPasswordValid = await verifyPassword(
    password,
    staff?.passwordHash ?? DUMMY_PASSWORD_HASH,
  );

  if (!staff || !staff.isActive || !isPasswordValid) {
    throw new UnauthorizedError(INVALID_CREDENTIALS_MESSAGE);
  }

  return { id: staff.id, name: staff.name, email: staff.email };
}

export function getSessionStaff(staffId) {
  return findActiveStaffById(staffId);
}
