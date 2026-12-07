FROM node:24-alpine

WORKDIR /app/server

COPY server/package.json server/package-lock.json ./
RUN npm ci --omit=dev

COPY server/prisma.config.js ./
COPY server/prisma ./prisma
RUN npx prisma generate

COPY server/src ./src
COPY client /app/client

# Aplica las migraciones pendientes antes de arrancar, para que la BBDD siempre esté al día.
CMD ["sh", "-c", "npx prisma migrate deploy && node src/server.js"]
