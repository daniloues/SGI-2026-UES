# Etapa 1: compilar el frontend (Vue 3 + Vite)
FROM node:22-alpine AS build-client
WORKDIR /app/client
COPY client/package*.json ./
RUN npm ci
COPY client/ ./
RUN npm run build

# Etapa 2: imagen final — Express sirve la API y el frontend compilado
FROM node:22-alpine
ENV NODE_ENV=production
WORKDIR /app
COPY server/package*.json ./server/
RUN npm ci --omit=dev --prefix server
COPY server/ ./server/
COPY --from=build-client /app/client/dist ./client/dist

# Heroku asigna el puerto vía $PORT; localmente se usa 5000.
EXPOSE 5000
CMD ["node", "server/src/index.js"]
