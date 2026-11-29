# El contexto de build es la raíz del repo (ver compose.yml).
FROM node:24-alpine

WORKDIR /app/server

COPY server/package.json server/package-lock.json ./
RUN npm ci --omit=dev

COPY server/src ./src

CMD ["node", "src/index.js"]
