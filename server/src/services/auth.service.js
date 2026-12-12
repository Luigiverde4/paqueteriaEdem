import { UnauthorizedError, ValidationError } from '../domain/errors.js';
import {
  findActiveStaffById,
  findStaffCredentialsByEmail,
} from '../repositories/staff.repository.js';
import { hashPassword, verifyPassword } from '../utils/password.js';

// Tope para no hashear megas de texto: una contraseña real nunca llega a tanto.
const PASSWORD_MAX_LENGTH = 128;
const INVALID_CREDENTIALS_MESSAGE = 'Email o contraseña incorrectos';

// Hash de una contraseña que no tiene nadie. Si el email no existe se verifica
// contra este, para que el login tarde lo mismo exista o no: si no, el tiempo de
// respuesta delataría qué emails son de un empleado.
const DUMMY_PASSWORD_HASH = await hashPassword('dummy-password-for-timing');

function readCredentials(input) {
  const { email, password } = input ?? {};
  const isValid =
    typeof email === 'string' &&
    typeof password === 'string' &&
    email.trim() !== '' &&
    password !== '' &&
    password.length <= PASSWORD_MAX_LENGTH;

  if (!isValid) {
    throw new ValidationError('El email y la contraseña son obligatorios');
  }

  // «Recepcion@EDEM.es » y «recepcion@edem.es» son el mismo empleado.
  return { email: email.trim().toLowerCase(), password };
}

// Cualquier fallo (email que no existe, empleado de baja o contraseña mala) da el
// mismo error, para no revelar qué parte es la que falla.
export async function login(input) {
  const { email, password } = readCredentials(input);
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
