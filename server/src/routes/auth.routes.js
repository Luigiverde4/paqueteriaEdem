import { Router } from 'express';
import {
  getMe,
  postLogin,
  postLogout,
} from '../controllers/auth.controller.js';
import { loginRateLimit } from '../middlewares/loginRateLimit.js';
import { requireStaff } from '../middlewares/requireStaff.js';
import { validateBody } from '../middlewares/validateBody.js';
import { loginSchema } from '../schemas/auth.schema.js';

// Se monta bajo /auth sin requireStaff: el login y el logout tienen que funcionar
// sin sesión, y solo /me la necesita.
export const authRouter = Router();

// La validación va antes del límite: una petición sin email o sin contraseña no
// prueba ninguna contraseña, así que responde 400 sin gastar intentos.
authRouter.post('/login', validateBody(loginSchema), loginRateLimit, postLogin);
authRouter.post('/logout', postLogout);
authRouter.get('/me', requireStaff, getMe);
