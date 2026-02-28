# RetroLoop Frontend

Next.js 16 frontend application.

## Architecture

- **Framework**: Next.js 16 (App Router) with TypeScript
- **Styling**: Tailwind CSS 4
- **Animations**: Framer Motion
- **State Management**: React Context + SWR for server state
- **Real-time**: Socket.IO client
- **UI Components**: Radix UI primitives + custom components

See [docs/ARCHITECTURE.md](../../docs/ARCHITECTURE.md) for route groups, provider hierarchy, and data flow details.

## Project Structure

```
apps/front/
├── app/                           # Next.js App Router
│   ├── (auth)/                    # Auth pages (login, signup, forgot/reset password)
│   ├── (app)/                     # Protected pages (dashboard)
│   ├── (public-app)/              # Public access (retro board, workspace view)
│   ├── (admin)/                   # Admin panel (users, workspaces, growth analytics)
│   ├── join/                      # Workspace invite links
│   ├── page.tsx                   # Landing page
│   └── layout.tsx                 # Root layout
├── components/
│   ├── ui/                        # Base primitives (Button, Input, Modal, DropdownMenu)
│   ├── auth/                      # Login/signup forms, social login
│   ├── brand/                     # Logo, SVG illustrations
│   ├── retro/                     # Retro board (cards, settings, action items, templates)
│   ├── workspace/                 # Workspace cards, settings, invite management
│   ├── admin/                     # Admin sidebar, data tables, confirm dialog
│   ├── growth/                    # Charts (line, bar, donut, funnel, heatmap)
│   ├── insights/                  # Word cloud, sentiment trends, activity charts
│   ├── marketing/                 # Landing page sections (hero, features, footer)
│   ├── onboarding/                # Tour tooltip, onboarding steps
│   ├── forms/                     # Password input with show/hide
│   └── user/                      # Edit profile modal
├── contexts/
│   ├── auth-context.tsx           # User authentication state
│   ├── websocket-context.tsx      # WebSocket connection management
│   └── analytics-context.tsx      # GDPR-aware event tracking
├── hooks/
│   ├── api/                       # SWR hooks (retrospectives, workspaces, user, insights, admin)
│   ├── use-form.ts                # Form handling with validation
│   ├── use-keyboard-navigation.ts # Keyboard navigation
│   ├── use-onboarding.ts          # Onboarding tour state
│   └── use-undo.ts                # Undo/redo stack
├── lib/
│   ├── api-client.ts              # REST API client (fetch wrapper)
│   ├── validations/               # Validation schemas (auth, workspace)
│   ├── utils/                     # Helper functions
│   ├── animations.ts              # Framer Motion animation presets
│   ├── consent.ts                 # GDPR consent management
│   ├── csv-export.ts              # CSV export utilities
│   ├── custom-templates.ts        # Custom template helpers
│   └── user-colors.ts             # User avatar color generation
└── public/                        # Static assets
```

## Available Commands

```bash
# Development
yarn dev                # Start development server (http://localhost:3000)
yarn build              # Build for production (standalone output)
yarn start              # Start production server

# Quality
yarn lint               # Run ESLint
yarn type-check         # TypeScript type checking (no emit)

# Testing
yarn test               # Run unit tests
yarn test:watch         # Run tests in watch mode
yarn test:coverage      # Generate coverage report
```

## Environment Variables

All environment variables are configured in the **root `.env` file**. See the root [README.md](../../README.md#environment-variables) and [`.env.example`](../../.env.example) for the complete list.

> **Note**: Variables prefixed with `NEXT_PUBLIC_` are embedded into the client-side bundle and are publicly visible.

## Testing

See [docs/TESTING.md](../../docs/TESTING.md) for the full testing guide including component test patterns, mocking strategies, and CI integration.

## Docker

A multi-stage `Dockerfile` is included using Next.js standalone output. Build from the repo root:

```bash
docker build -f apps/front/Dockerfile \
  --build-arg NEXT_PUBLIC_API_URL=https://api.example.com/api \
  --build-arg NEXT_PUBLIC_WS_URL=https://api.example.com \
  -t retroloop-frontend .
```

`NEXT_PUBLIC_*` variables must be passed as build args since they are baked into the client bundle at build time.

## License

MIT
