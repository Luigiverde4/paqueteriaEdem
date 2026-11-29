FROM node:24-alpine

WORKDIR /app/server

COPY server/package.json server/package-lock.json ./
RUN npm ci --omit=dev

COPY server/src ./src
COPY client /app/client

CMD ["node", "src/server.js"]
