# Stage 1: build the app with Node 22
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

# Stage 2: a small Node server serves the built app, and live mode when GROQ_API_KEY is set.
# It has no npm dependencies, so only the built files and the server are copied in.
FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production PORT=8080
COPY --from=build /app/dist ./dist
COPY server ./server
USER node
EXPOSE 8080
CMD ["node", "server/server.mjs"]
