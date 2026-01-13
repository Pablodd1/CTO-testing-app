FROM node:20-alpine AS build

WORKDIR /app

COPY package.json package-lock.json* ./
COPY tsconfig.base.json ./tsconfig.base.json
COPY apps/backend/package.json ./apps/backend/package.json
COPY packages/shared/package.json ./packages/shared/package.json

RUN npm install

COPY apps/backend ./apps/backend
COPY packages/shared ./packages/shared

RUN npm --workspace packages/shared run build && npm --workspace apps/backend run build

FROM node:20-alpine AS runner

WORKDIR /app

COPY package.json package-lock.json* ./
COPY apps/backend/package.json ./apps/backend/package.json
COPY packages/shared/package.json ./packages/shared/package.json

RUN npm install --omit=dev

COPY --from=build /app/apps/backend/dist ./apps/backend/dist
COPY --from=build /app/packages/shared/dist ./packages/shared/dist

EXPOSE 3001

CMD ["node", "apps/backend/dist/server.js"]
