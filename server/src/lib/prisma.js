import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../../generated/prisma/index.js';

// Una única instancia para toda la aplicación: cada PrismaClient abre su propio
// pool de conexiones, así que crear uno por fichero multiplicaría las conexiones
// abiertas con PostgreSQL.
export const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});
