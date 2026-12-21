# System Design — Swiggy Campus

## 1. High-Level Architecture

```mermaid
flowchart LR
  subgraph Client["React 18 + Vite SPA"]
    UI["Discover / SquadCart / MessPass / AI / Impact"]
    QR["QR Code Generator"]
    WS["Socket.IO Client"]
  end

  subgraph Edge["Gateway / Nginx"]
    NGX["TLS + Reverse Proxy + WS Upgrade"]
  end

  subgraph API["Node.js + Express API"]
    AUTH["OAuth 2.0 / 2.1 PKCE + JWT"]
    PRICE["TruePrice™ Engine"]
    AI["Multi-Factor AI Ranker"]
    SPLIT["Group Bill Splitter"]
    SUB["MessPass Scheduler"]
    MCP["Swiggy MCP JSON-RPC Client"]
    SOCK["Socket.IO Room Server"]
  end

  subgraph Data["Persistence & Cache"]
    MONGO[("MongoDB / Atlas")]
    REDIS[("Redis Pub/Sub & Rate Limit")]
  end

  subgraph Ext["External Ecosystem"]
    SWIGGY["Swiggy MCP (mcp.swiggy.com/food)"]
    GOOGLE["Google / GitHub OAuth 2.0"]
    LLM["Gemini 2.0 Flash (optional)"]
  end

  UI --> NGX --> API
  WS <--> NGX <--> SOCK
  AUTH --> GOOGLE
  MCP --> SWIGGY
  AI --> LLM
  API --> MONGO
  SOCK <--> REDIS
```

## 2. Core Data Models (MongoDB / Mongoose)

- **`User`** — OAuth identity (`provider`, `providerId`, `email`), campus/hostel/room, `preferences` (diet, dailyBudget, highProtein, favoriteCuisines), `swiggyLinked`, `totalSavings`.
- **`Restaurant`** — Partner metadata, distance, ETA, delivery/packaging fees, `openLate`, `openInVacation`, campus coupon rules.
- **`MenuItem`** — Indexed by `basePrice` and `diet`, stores `portionGrams`, `calories`, `proteinGrams`, `mealWindows`, `isSubscriptionEligible`, `isGroupCombo`.
- **`GroupOrder`** — Room `code` (unique indexed), `members[]` with payment status (`paid`/`pending`), `items[]` attributed to member IDs, lock timer, status lifecycle (`open → locked → ordered → delivered`).
- **`Subscription`** — Plan details, `mealsRemaining`, `status` (`active`/`paused`/`expired`), `vacationMode`, `pauseHistory[]`, `redemptions[]`.
- **`Order`** — Historical orders across all sources (`budget-finder`, `ai-pick`, `group-order`, `messpass`) used to train the AI ranker.
- **`McpLog`** — Audit log of JSON-RPC 2.0 tool calls, latency, status, and mode (`live`/`simulated`).

## 3. Security & Auth Architecture

- **OAuth 2.0 Authorization Code Flow** with CSRF `state` validation cookie for Google & GitHub.
- **OAuth 2.1 + PKCE (`S256`)** handshake implemented using Node `crypto` (`generatePkcePair`) for connecting user-scoped **Swiggy MCP** Bearer tokens.
- **JWT Sessions** stored in `HttpOnly`, `SameSite=Lax` (or `None; Secure` in production) cookies.
- **Hardening**: Helmet headers, Zod request schema validation, API rate limiting (180 req/min/IP), non-root Docker user, graceful `SIGTERM` shutdown.

## 4. Scalability Strategy (Pilot → 200+ Campuses)

1. **Horizontal API Scaling:** Stateless Express instances behind a load balancer; move Socket.IO adapter to Redis Pub/Sub (`@socket.io/redis-adapter`) so group order rooms sync across replicas.
2. **Read Performance:** Redis cache for campus restaurant menus & TruePrice calculations (TTL 60–120s), compound MongoDB index on `(restaurantSlug, diet, basePrice)`.
3. **Operational Resilience:** `/health` and `/ready` Kubernetes/Render probes; circuit-breaker fallback on Swiggy MCP / LLM calls so discovery never goes down.
4. **Delivery Batching:** Pool `GroupOrder` locks into 15-minute hostel dispatch waves to minimize rider trips per hostel block.

## 5. Key API Surface

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/api/meals` | TruePrice™ budget filter & value sorting |
| `GET` | `/api/ai/recommendations` | Personalized contextual rankings |
| `POST` | `/api/ai/chat` | NL craving assistant orchestrated via Swiggy MCP |
| `GET/POST` | `/api/group-orders` | List / create hostel SquadCart pools |
| `POST` | `/api/group-orders/:code/join` | Join via invite link / QR (supports demo simulation) |
| `POST` | `/api/group-orders/:code/items` | Add item & broadcast live via Socket.IO |
| `POST` | `/api/group-orders/:code/settle` | Toggle UPI split settlement status |
| `GET` | `/api/subscriptions/plans` | Fetch MessPass plans & eligible meals |
| `POST` | `/api/subscriptions/pause` | Pause pass & extend expiry date |
| `POST` | `/api/subscriptions/vacation-mode` | Toggle vacation hostel kitchens |
| `POST` | `/api/subscriptions/redeem` | Redeem 1 meal credit |
| `GET/POST` | `/api/mcp/rpc` | JSON-RPC 2.0 MCP endpoint (`tools/list`, `tools/call`) |
| `GET` | `/api/auth/google` | Live Google OAuth 2.0 entry |
| `POST` | `/api/auth/swiggy-pkce/init` | Generate RFC 7636 PKCE challenge |
