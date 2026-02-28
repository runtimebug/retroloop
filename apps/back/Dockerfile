# Build stage
FROM node:24-alpine AS builder

WORKDIR /app

# Enable Corepack for Yarn 4
RUN corepack enable

# Copy package files
COPY package.json yarn.lock .yarnrc.yml ./
COPY packages/shared-types/package.json ./packages/shared-types/
COPY apps/back/package.json ./apps/back/
COPY apps/front/package.json ./apps/front/

# Install dependencies
RUN yarn install --immutable

# Copy source code
COPY tsconfig.json ./
COPY packages/shared-types ./packages/shared-types
COPY apps/back ./apps/back

# Build shared types
RUN yarn workspace @retro/shared-types build-lib

# Build backend
RUN yarn workspace back build

# Production stage
FROM node:24-alpine AS production

WORKDIR /app

# Enable Corepack
RUN corepack enable

# Copy package files
COPY package.json yarn.lock .yarnrc.yml ./
COPY packages/shared-types/package.json ./packages/shared-types/
COPY apps/back/package.json ./apps/back/
COPY apps/front/package.json ./apps/front/

# Install dependencies
RUN yarn install --immutable

# Copy built files from builder
COPY --from=builder /app/packages/shared-types/build ./packages/shared-types/build
COPY --from=builder /app/apps/back/dist ./apps/back/dist
COPY --from=builder /app/apps/back/drizzle ./apps/back/drizzle

# Set environment
ENV NODE_ENV=production
ENV PORT=3001

EXPOSE 3001

WORKDIR /app/apps/back

CMD ["node", "dist/main"]
