# WebSocket Protocol

Real-time communication protocol between the Next.js frontend and NestJS backend, built on [Socket.IO](https://socket.io/).

## Overview

| Property | Value |
|---|---|
| Transport | Socket.IO (WebSocket with polling fallback) |
| Server URL | `NEXT_PUBLIC_WS_URL` env var (default `http://localhost:3001`) |
| CORS origin | `FRONTEND_URL` env var (default `http://localhost:3000`) |
| Credentials | `withCredentials: true` (cookies sent cross-origin) |
| Room model | Each retrospective ID is a Socket.IO room; events are broadcast to `server.to(retroId)` |

Source files:

- **Gateway** — `apps/back/src/gateways/retro.gateway.ts`
- **Handlers** — `apps/back/src/gateways/handlers/*.handler.ts`
- **Guards** — `apps/back/src/gateways/guards/ws-jwt.guard.ts`, `ws-rate-limit.guard.ts`
- **Shared types** — `packages/shared-types/src/events/websocket-events.ts`
- **Frontend context** — `apps/front/contexts/websocket-context.tsx`

---

## Authentication

Every WebSocket message passes through `WsJwtGuard`. The guard extracts a JWT from the socket in priority order:

1. **httpOnly cookie** (preferred) — cookie name `auth_token`, sent automatically via `withCredentials: true`.
2. **Handshake auth** (fallback) — `socket.handshake.auth.token`.

The JWT payload must contain `{ sub: string, email: string }`. On success the guard attaches `{ id, email }` to `client.user`. The guard also checks that the user is not suspended.

Failure at any step throws a `WsException('Unauthorized')` and rejects the message.

---

## Connection Lifecycle

### Client configuration

```ts
io(WS_URL, {
  withCredentials: true,
  autoConnect: true,
  reconnection: true,
  reconnectionAttempts: 20,
  reconnectionDelay: 1000,     // 1 s initial delay
  reconnectionDelayMax: 10000, // 10 s max delay (exponential backoff)
});
```

### Connection states

The frontend tracks four states: `connecting`, `connected`, `disconnected`, `reconnecting`.

### Reconnection behavior

On reconnect, the client automatically re-emits `retro:join` for the last active retro so participants seamlessly rejoin the session. Timer state is restored from `retro.timerEndAt` / `retro.timerPausedRemaining` in the `retro:joined` response.

### Disconnect handling

When a client disconnects, the server checks whether the user has other active sockets in the same retro room. A `participant:left` event is only emitted when the user's **last** socket disconnects — multiple tabs for the same user do not trigger spurious leave events.

### Server startup

On module init the server reconstructs active timers from the database (retrospectives with `timerEndAt` in the future), scheduling `setTimeout` callbacks so `timer:stopped` fires at the correct time even after a restart.

---

## Events Reference

All events require JWT authentication (enforced by `WsJwtGuard`). Additional authorization checks are noted per event.

### Session

| Direction | Event | Payload | Auth | Notes |
|---|---|---|---|---|
| client → server | `retro:join` | `retroId: string` | Retro access (member or public) | Joins the Socket.IO room; server responds with `retro:joined` |
| client → server | `retro:leave` | `retroId: string` | Authenticated | Leaves the Socket.IO room |
| server → client | `retro:joined` | `{ retro: Retrospective, participants: ParticipantInfo[] }` | — | Sent to the joining client only; includes full retro state and timer info |
| server → client | `retro:updated` | `Partial<Retrospective>` | — | Partial retro update broadcast |
| server → client | `participant:joined` | `ParticipantInfo` | — | Broadcast to room (excluding sender) |
| server → client | `participant:left` | `userId: string` | — | Broadcast when user's last socket leaves |

```ts
interface ParticipantInfo {
  userId: string;
  name: string;
  avatarUrl?: string;
  role: string;        // "admin" | "member" | "participant"
  isOnline: boolean;
}
```

### Cards

| Direction | Event | Payload | Auth | Notes |
|---|---|---|---|---|
| client → server | `card:create` | `{ content: string, columnId: string, retroId: string }` | Retro access | Atomic transaction with row-level locking for card-limit enforcement; max content length 5000 chars |
| client → server | `card:update` | `{ cardId: string, content?: string, retroId: string, version: number }` | Retro access | Optimistic locking — server rejects if `version` doesn't match |
| client → server | `card:delete` | `{ cardId: string, retroId: string }` | Retro access | Only card author can delete |
| client → server | `card:move` | `{ cardId: string, columnId: string, order: number, retroId: string }` | Retro access | |
| client → server | `card:group` | `{ cardId: string, targetCardId: string, retroId: string }` | Retro access | Groups dragged card under target; both cards receive the same `groupId` |
| client → server | `card:ungroup` | `{ cardId: string, retroId: string }` | Retro access | If only one card remains in the group, that card is auto-ungrouped too |
| server → client | `card:created` | `Card` | — | Full `Card` object broadcast to room |
| server → client | `card:updated` | `Card` | — | Full `Card` object (with incremented `version`) |
| server → client | `card:deleted` | `cardId: string` | — | |
| server → client | `card:moved` | `{ cardId: string, columnId: string, order: number }` | — | |
| server → client | `card:grouped` | `{ cardId: string, groupId: string, userId?: string }` | — | May fire twice (once per card in a new group) |
| server → client | `card:ungrouped` | `{ cardId: string }` | — | May fire twice if auto-ungrouping the last remaining card |

### Columns

| Direction | Event | Payload | Auth | Notes |
|---|---|---|---|---|
| client → server | `column:update` | `{ columnId: string, title: string, description?: string, color?: string, icon?: ColumnIcon, retroId: string }` | **Facilitator only** | |
| client → server | `column:reorder` | `{ columnId: string, newOrder: number, retroId: string }` | **Facilitator only** | |
| server → client | `column:updated` | `{ columnId: string, title: string, description?: string, color?: string, icon?: ColumnIcon }` | — | |
| server → client | `column:reordered` | `{ columns: { id: string, order: number }[] }` | — | Returns all column orders for consistent reordering |

### Voting

| Direction | Event | Payload | Auth | Notes |
|---|---|---|---|---|
| client → server | `vote:add` | `{ cardId: string, retroId: string }` | Retro access | Atomic transaction with row-level locking; enforces `maxVotesPerUser` and `maxVotesPerCard` |
| client → server | `vote:remove` | `{ cardId: string, retroId: string }` | Retro access | |
| server → client | `vote:added` | `{ cardId: string, userId: string }` | — | |
| server → client | `vote:removed` | `{ cardId: string, userId: string }` | — | |

### Reactions

| Direction | Event | Payload | Auth | Notes |
|---|---|---|---|---|
| client → server | `reaction:add` | `{ cardId: string, emoji: string, retroId: string }` | Retro access | Emoji must be one of the valid set (see below) |
| client → server | `reaction:remove` | `{ cardId: string, emoji: string, retroId: string }` | Retro access | |
| server → client | `reaction:added` | `{ cardId: string, emoji: string, userId: string }` | — | |
| server → client | `reaction:removed` | `{ cardId: string, emoji: string, userId: string }` | — | |

Valid emojis: `👍 👎 ❤️ 🎉 🤔 👏 🔥 😂 😮 😢`

### Timer

| Direction | Event | Payload | Auth | Notes |
|---|---|---|---|---|
| client → server | `timer:start` | `{ retroId: string, duration: number }` | Facilitator (or any participant if `allowParticipantTimers` is enabled) | `duration` in seconds; max 3600 (1 hour) |
| client → server | `timer:pause` | `{ retroId: string }` | Same as `timer:start` | |
| client → server | `timer:resume` | `{ retroId: string }` | Same as `timer:start` | |
| client → server | `timer:stop` | `{ retroId: string }` | Same as `timer:start` | |
| server → client | `timer:started` | `{ duration: number, endAt: Date }` | — | Clients compute remaining time locally from `endAt` |
| server → client | `timer:paused` | `{ remaining: number }` | — | `remaining` in seconds |
| server → client | `timer:resumed` | `{ duration: number, endAt: Date }` | — | |
| server → client | `timer:stopped` | _(no payload)_ | — | Fired on manual stop or when timer expires server-side |

### Action Items

| Direction | Event | Payload | Auth | Notes |
|---|---|---|---|---|
| client → server | `action-item:create` | `{ content: string, retroId: string, workspaceId: string, cardId?: string, assigneeId?: string, dueDate?: string }` | Retro access | Max content length 5000 chars; `dueDate` is ISO 8601 string |
| client → server | `action-item:update` | `{ actionItemId: string, retroId: string, content?: string, assigneeId?: string \| null, status?: ActionItemStatus, dueDate?: string \| null }` | Retro access | Set `assigneeId` or `dueDate` to `null` to clear |
| client → server | `action-item:delete` | `{ actionItemId: string, retroId: string }` | Retro access | |
| server → client | `action-item:created` | `ActionItem` | — | Full `ActionItem` object |
| server → client | `action-item:updated` | `ActionItem` | — | |
| server → client | `action-item:deleted` | `actionItemId: string` | — | |

### System

| Direction | Event | Payload | Auth | Notes |
|---|---|---|---|---|
| server → client | `workspace:visibility_changed` | `{ workspaceId: string, isPublic: boolean }` | — | Triggered by internal event bus (`workspace.visibility.changed`) |
| server → client | `retro:access_revoked` | `{ reason: string }` | — | Sent when workspace becomes private and user is not a member; client should redirect away |
| server → client | `error` | `message: string` | — | Generic error event |
| server → client | `exception` | `{ status: string, message: string }` | — | NestJS `WsException` delivery channel (see [Error Handling](#error-handling)) |

---

## Rate Limits

Enforced by `WsRateLimitGuard` using an in-memory sliding-window algorithm. Limits are per user per event type. The memory store is cleaned up every 5 minutes.

| Event | Max events / 60 s | Disconnect after N violations |
|---|---|---|
| `retro:join` | 10 | 3 |
| `retro:leave` | 10 | 3 |
| `card:create` | 20 | 2 |
| `card:update` | 30 | 2 |
| `card:delete` | 20 | 2 |
| `card:move` | 50 | 3 |
| `card:group` | 20 | 2 |
| `card:ungroup` | 20 | 2 |
| `column:update` | 20 | 2 |
| `column:reorder` | 30 | 3 |
| `vote:add` | 50 | 3 |
| `vote:remove` | 50 | 3 |
| `reaction:add` | 60 | 3 |
| `reaction:remove` | 60 | 3 |
| `timer:start` | 15 | 3 |
| `timer:stop` | 15 | 3 |
| `action-item:create` | 20 | 2 |
| `action-item:update` | 30 | 2 |
| `action-item:delete` | 20 | 2 |
| _(default fallback)_ | 30 | 3 |

When a rate limit is exceeded, the server throws a `WsException` with the message:

```
Rate limit exceeded for <event>. Please slow down. (<count>/<max> events in 60s)
```

After the violation threshold is reached, the client is **forcefully disconnected**.

---

## Sequence Diagrams

### Connection and Authentication

```mermaid
sequenceDiagram
    participant Client
    participant SocketIO as Socket.IO Server
    participant Guard as WsJwtGuard

    Client->>SocketIO: connect (withCredentials: true)
    SocketIO-->>Client: connect (socket.id assigned)
    Note over Client: connectionState = "connected"

    Client->>SocketIO: any event (e.g. retro:join)
    SocketIO->>Guard: canActivate()
    Guard->>Guard: Extract JWT from cookie or handshake.auth
    Guard->>Guard: Verify JWT & check user not suspended
    alt Valid token
        Guard-->>SocketIO: true (client.user set)
        SocketIO->>SocketIO: Proceed to handler
    else Invalid / missing token
        Guard-->>SocketIO: WsException("Unauthorized")
        SocketIO-->>Client: exception { status: "error", message: "Unauthorized" }
    end
```

### Join Retro and Participant Sync

```mermaid
sequenceDiagram
    participant Client as Joining Client
    participant Server as RetroGateway
    participant Room as Other Clients in Room

    Client->>Server: retro:join (retroId)
    Server->>Server: Verify retro access (membership or public)
    Server->>Server: Build ParticipantInfo
    Server->>Server: client.join(retroId)
    Server-->>Client: retro:joined { retro, participants[] }
    Server-->>Room: participant:joined (ParticipantInfo)

    Note over Client: Restores timer state from retro.timerEndAt

    Client->>Server: retro:leave (retroId)
    Server->>Server: client.leave(retroId)
    Server-->>Room: participant:left (userId)
    Note over Server: Only emitted when user's last socket leaves
```

### Card Create Flow

```mermaid
sequenceDiagram
    participant Client
    participant Server as CardHandler
    participant DB as Database

    Client->>Server: card:create { content, columnId, retroId }
    Server->>Server: verifyRetroAccess(userId, retroId)
    Server->>Server: Validate content length <= 5000
    Server->>DB: createWithLimitCheck (atomic transaction + row lock)
    alt Under card limit
        DB-->>Server: Card
        Server-->>Client: card:created (Card) [broadcast to room]
    else Over limit
        DB-->>Server: Error
        Server-->>Client: exception { message: "Card limit reached" }
    end
```

### Vote Flow

```mermaid
sequenceDiagram
    participant Client
    participant Server as VoteHandler
    participant DB as Database

    Client->>Server: vote:add { cardId, retroId }
    Server->>Server: verifyRetroAccess(userId, retroId)
    Server->>DB: addVoteAtomic (checks maxVotesPerUser, maxVotesPerCard)
    alt Under vote limits
        DB-->>Server: OK
        Server-->>Client: vote:added { cardId, userId } [broadcast to room]
    else Over limit
        DB-->>Server: Error
        Server-->>Client: exception { message: "Vote limit exceeded" }
    end
```

### Timer Lifecycle

```mermaid
sequenceDiagram
    participant Client
    participant Server as TimerHandler
    participant Room as All Clients in Room
    participant DB as Database

    Client->>Server: timer:start { retroId, duration }
    Server->>Server: Validate duration <= 3600s
    Server->>Server: verifyRetroAccess + verifyFacilitator (if needed)
    Server->>DB: startTimer(retroId, userId, duration)
    DB-->>Server: retro { timerEndAt }
    Server->>Server: Schedule setTimeout for expiration
    Server-->>Room: timer:started { duration, endAt }

    Note over Room: Clients countdown locally from endAt

    Client->>Server: timer:pause { retroId }
    Server->>DB: pauseTimer(retroId)
    Server->>Server: Clear scheduled timeout
    Server-->>Room: timer:paused { remaining }

    Client->>Server: timer:resume { retroId }
    Server->>DB: resumeTimer(retroId)
    Server->>Server: Schedule new setTimeout
    Server-->>Room: timer:resumed { duration, endAt }

    Note over Server: If timer expires naturally:
    Server->>Server: setTimeout callback fires
    Server-->>Room: timer:stopped
    Server->>DB: stopTimer(retroId)

    Client->>Server: timer:stop { retroId }
    Server->>DB: stopTimer(retroId)
    Server->>Server: Clear scheduled timeout
    Server-->>Room: timer:stopped
```

---

## Error Handling

### WsException delivery

NestJS delivers `WsException` errors on the **`exception`** event (not the standard `error` event). The payload shape is:

```ts
{ status: "error", message: string }
```

The frontend listens on the underlying socket:

```ts
(socket as Socket).on('exception', (error: unknown) => {
  console.error('[WebSocket] Server exception:', error);
});
```

### Edit conflict detection

`card:update` uses optimistic locking. The client must send the card's current `version` number. If another client has modified the card since the version was read, the server rejects the update with a `WsException` and the client must re-fetch before retrying.

### Validation errors

| Constraint | Error |
|---|---|
| Card content > 5000 chars | `Card content exceeds maximum length of 5000 characters` |
| Action item content > 5000 chars | `Action item content must be 5000 characters or less` |
| Timer duration > 3600 s | `Timer duration cannot exceed 3600 seconds (1 hour).` |
| Invalid reaction emoji | `Invalid emoji. Valid emojis are: 👍, 👎, ❤️, 🎉, 🤔, 👏, 🔥, 😂, 😮, 😢` |
| Card limit exceeded | `Card limit reached for this retrospective` |
| Vote limit exceeded | Per-user or per-card vote limit message |
| Not facilitator | `Access denied: Only facilitators can perform this action` |
| No retro access | `Access denied: You do not have access to this retrospective` |
| Account suspended | `Account suspended` |

### Access revocation

When a workspace switches from public to private, the server:

1. Emits `workspace:visibility_changed` to all connected clients in that workspace's retros.
2. Evicts non-members by emitting `retro:access_revoked` and removing them from the room.
3. Retros marked individually as `isPublic` are exempt from eviction.
