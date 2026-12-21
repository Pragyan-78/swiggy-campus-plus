# Swiggy Campus — Food for Thought 2.0 Prototype

[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/Pragyan-78/swiggy-campus-plus)

A full-stack **MERN** web application built for **Swiggy || Food for Thought 2.0** (customized with **NIT Silchar** hostels) combining four high-impact student dining innovations into one unified campus experience — complete with **OAuth 2.0 / OAuth 2.1 PKCE**, real-time **Socket.IO**, **Swiggy MCP** JSON-RPC 2.0 integration, **Dineout Campus**, **Docker**, and **CI/CD**.

---

## Core Modules

1. **Daily Budget Meal Finder (`TruePrice™`)**
   - Presets: **Under ₹50, ₹100, ₹150, ₹200** + custom slider.
   - **All-inclusive pricing**: displays final payable price including delivery, packaging, platform fee, and 5% GST minus auto-applied campus coupons.
   - Ranks meals by **Max Value (Qty/₹ & kcal/₹)**, **Cheapest Total**, **Nearest & Fastest**, or **Protein/₹**.
2. **AI Food Recommender & Craving Assistant (`Campus AI`)**
   - Multi-factor scoring across previous order history, daily budget, diet, protein preference, portion value, and live IST meal window (Breakfast / Lunch / Snack / Dinner / Late-Night).
   - Explainable AI badges on every pick + interactive chat drawer orchestrated via **Swiggy MCP** tool calls (with optional live `GEMINI_API_KEY` support).
3. **Hostel / PG Group Ordering (`SquadCart`)**
   - Create a group pool for any hostel/PG block, share invite link or **scannable QR code**.
   - Real-time multi-user cart sync via **Socket.IO**.
   - **Automatic Fair Bill Split**: each student pays their own food + proportional GST + evenly split pooled delivery/packaging fee, with **UPI deep-link settlement** and solo-vs-group savings callouts.
   - Includes a **Demo: Friend Joins** button for effortless video walkthroughs.
4. **Monthly Student Meal Subscription (`MessPass`)**
   - Plans including **Monthly MessPass 20 (₹2,000 / 20 meals)**, Weekly Sprint, High-Protein Campus, and **Vacation Hostel Pass** (for students staying in hostels during campus breaks).
   - **Holiday Pause & Auto-Rollover**: pause date range automatically extends expiry date.
   - **Vacation Hostel Mode**: surfaces partner kitchens guaranteed open during vacations.
   - 1-tap lunch/dinner meal credit redemption.
5. **System Design & Business Impact Dashboard**
   - Interactive architecture diagram, live unit-economics simulator (GMV lift, MessPass MRR, delivery savings), and 5-slide pitch alignment map.

---

## Swiggy MCP Integration

Implemented in [`server/src/services/swiggyMcp.js`](server/src/services/swiggyMcp.js) using standard **JSON-RPC 2.0** aligned with `https://mcp.swiggy.com/food`:

- `search_restaurants`
- `get_restaurant_menu`
- `find_budget_meals`
- `apply_best_coupon`
- `estimate_group_delivery_savings`
- `update_food_cart`

Click the **MCP Active** pill in the top navbar to open the **Live MCP Inspector Drawer**, run tools interactively, and inspect JSON-RPC call traces & latency.

---

## Tech Stack

- **Frontend:** React 18, Vite, Tailwind CSS, Lucide Icons, Recharts, `qrcode.react`, Socket.IO Client
- **Backend:** Node.js, Express.js, Socket.IO, Zod validation, Helmet, Rate Limiting, Morgan
- **Database:** MongoDB + Mongoose (with automatic seeded in-memory fallback when `MONGO_URI` is omitted for instant zero-config local demos)
- **Auth:** Google OAuth 2.0, GitHub OAuth 2.0, Swiggy OAuth 2.1 + PKCE (`S256`), HttpOnly JWT sessions, Demo Campus Login
- **DevOps:** Multi-stage `Dockerfile`, `docker-compose.yml` (`app` + `mongo:7` + `redis:7-alpine`), GitHub Actions CI/CD, `render.yaml`, `railway.json`, `vercel.json`, `nginx.conf`

---

## Quick Start (Local)

```bash
# 1. Install dependencies
npm run install:all

# 2. (Optional) copy .env.example to .env and add MONGO_URI / GOOGLE_CLIENT_ID / GEMINI_API_KEY
cp .env.example .env

# 3. Run unit tests
npm test

# 4. Run full stack in development (API on :5000, Web on :5173)
npm run dev
```

Or run the **full containerized stack (App + MongoDB + Redis)** with Docker:

```bash
docker compose up --build -d
# Open http://localhost:5000
```

---

## Documentation

- [`docs/SYSTEM_DESIGN.md`](docs/SYSTEM_DESIGN.md) — Architecture, Mermaid diagram, database schemas, security, scaling
- [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md) — Live deployment on Render / Railway / Vercel + OAuth & Swiggy MCP setup
- [`docs/PITCH_GUIDE.md`](docs/PITCH_GUIDE.md) — 5-slide presentation outline & 2-minute prototype demo script

---

> **Competition Notice:** Built for Swiggy Food for Thought 2.0. Do not publish or showcase publicly without prior approval from Swiggy per competition guidelines.
