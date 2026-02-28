# Build stage
FROM node:24-alpine AS builder

WORKDIR /app

# Enable Corepack for Yarn 4
RUN corepack enable

# Copy package files
COPY package.json yarn.lock .yarnrc.yml ./
COPY packages/shared-types/package.json ./packages/shared-types/
COPY apps/front/package.json ./apps/front/
COPY apps/back/package.json ./apps/back/

# Install dependencies
RUN yarn install --immutable

# Copy source code
COPY tsconfig.json ./
COPY packages/shared-types ./packages/shared-types
COPY apps/front ./apps/front

# Build shared types
RUN yarn workspace @retro/shared-types build-lib

# Accept NEXT_PUBLIC_* variables as build args (baked into client bundle)
ARG NEXT_PUBLIC_API_URL
ARG NEXT_PUBLIC_WS_URL
ARG NEXT_PUBLIC_SENTRY_DSN
ARG NEXT_PUBLIC_SENTRY_ENABLED
ARG NEXT_PUBLIC_GOOGLE_ENABLED

ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL
ENV NEXT_PUBLIC_WS_URL=$NEXT_PUBLIC_WS_URL
ENV NEXT_PUBLIC_SENTRY_DSN=$NEXT_PUBLIC_SENTRY_DSN
ENV NEXT_PUBLIC_SENTRY_ENABLED=$NEXT_PUBLIC_SENTRY_ENABLED
ENV NEXT_PUBLIC_GOOGLE_ENABLED=$NEXT_PUBLIC_GOOGLE_ENABLED

# Build frontend (standalone output)
ENV NEXT_TELEMETRY_DISABLED=1
RUN yarn workspace front build

# Production stage
FROM node:24-alpine AS production

WORKDIR /app

# Copy standalone build (includes its own node_modules)
COPY --from=builder /app/apps/front/.next/standalone ./
COPY --from=builder /app/apps/front/.next/static ./apps/front/.next/static
COPY --from=builder /app/apps/front/public ./apps/front/public

# Set environment
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000

EXPOSE 3000

CMD ["node", "apps/front/server.js"]
