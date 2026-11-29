# El contexto de build es la raíz del repo (ver compose.yml): la imagen
# necesita server/ y también client/, que Express sirve como estáticos.
FROM node:24-alpine

WORKDIR /app/server

# Primero solo las dependencias, para que Docker reutilice esta capa
# mientras no cambie el package-lock.json.
COPY server/package.json server/package-lock.json ./
RUN npm ci --omit=dev

COPY server/src ./src
COPY client /app/client

USER node

# node directamente (no npm start) para que reciba las señales de parada de Docker.
CMD ["node", "src/index.js"]
