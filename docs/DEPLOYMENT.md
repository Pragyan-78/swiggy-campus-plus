# Live Deployment Guide (Under 5 Minutes)

The repository includes a **unified multi-stage `Dockerfile`** (builds the React SPA and serves it from the Express + Socket.IO API on a single port) plus blueprints for **Render**, **Railway**, **Docker Compose**, and **Vercel**.

---

## Option 1: Fastest Live URL — Render (Free Tier, Recommended)

1. Push this folder to a **private** GitHub repository (important per Swiggy competition confidentiality rules!).
2. Go to [render.com](https://render.com) → **New** → **Blueprint** → select your GitHub repo.
3. Render automatically reads `render.yaml`, builds `Dockerfile`, sets `/health` probe, and generates `JWT_SECRET` & `COOKIE_SECRET`.
4. (Optional) Add environment variables in Render Dashboard:
   - `MONGO_URI` — free MongoDB Atlas M0 connection string (if omitted, app runs cleanly with seeded in-memory data!)
   - `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` — enables live Google OAuth 2.0
   - `GEMINI_API_KEY` — enables Gemini 2.0 Flash responses inside Campus AI Chat
   - `SWIGGY_MCP_MODE=live` + `SWIGGY_MCP_BEARER_TOKEN` — switches MCP adapter to live `mcp.swiggy.com/food`
5. Click **Apply** — your live HTTPS URL (with working WebSockets for SquadCart) goes live in ~3 minutes!

---

## Option 2: Railway

1. Push to a private GitHub repo.
2. Go to [railway.com](https://railway.com) → **New Project** → **Deploy from GitHub Repo**.
3. Railway detects `railway.json` + `Dockerfile` automatically.
4. Optionally add Railway's MongoDB plugin and set `MONGO_URI=${{MongoDB.MONGO_URL}}`.

---

## Option 3: Local Docker Compose (Full MERN + Redis Stack)

```bash
docker compose up --build -d
# App:   http://localhost:5000
# Mongo: localhost:27017
# Redis: localhost:6379
# Check health: curl http://localhost:5000/ready
```

---

## Setting Up Google OAuth 2.0 (Optional)

1. Open Google Cloud Console → **APIs & Services** → **Credentials** → **Create OAuth 2.0 Client ID**.
2. Application type: **Web application**.
3. Authorized redirect URI:
   - Local: `http://localhost:5000/api/auth/google/callback`
   - Production: `https://<your-render-url>/api/auth/google/callback`
4. Copy `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` into your `.env` / Render env vars.
5. The **Continue with Google (OAuth 2.0)** button in the Sign In modal activates automatically!

---

## Enabling Live Swiggy MCP

1. Obtain a user-scoped OAuth 2.1 + PKCE Bearer token following the [Swiggy MCP Builders docs](https://mcp.swiggy.com/builders).
2. Set `SWIGGY_MCP_MODE=live` and `SWIGGY_MCP_BEARER_TOKEN=<token>`.
3. Open the **MCP Live** pill in the navbar to verify live JSON-RPC calls to `https://mcp.swiggy.com/food`.
