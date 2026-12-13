import { Router } from 'express';
import {
  getMe,
  postLogin,
  postLogout,
} from '../controllers/auth.controller.js';
import { loginRateLimit } from '../middlewares/loginRateLimit.js';
import { requireStaff } from '../middlewares/requireStaff.js';

// Se monta bajo /auth sin requireStaff: el login y el logout tienen que funcionar
// sin sesión, y solo /me la necesita.
export const authRouter = Router();

authRouter.post('/login', loginRateLimit, postLogin);
authRouter.post('/logout', postLogout);
authRouter.get('/me', requireStaff, getMe);
