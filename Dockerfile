# One image: the Express API serving the built React app.

# 1. Build the React app
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
COPY server/package.json server/
COPY client/package.json client/
RUN npm ci
COPY client client
RUN npm run build -w client

# 2. Server with production dependencies only, plus the built app
FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY package.json package-lock.json ./
COPY server/package.json server/
COPY client/package.json client/
RUN npm ci --omit=dev --workspace server
COPY server server
COPY --from=build /app/client/dist client/dist
EXPOSE 4000
CMD ["node", "server/src/index.js"]
