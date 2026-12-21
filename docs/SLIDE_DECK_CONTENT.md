# Swiggy Food for Thought 2.0 — 5-Slide Pitch Deck (Copy-Paste Ready)

> **Design Tips:** Use Swiggy Orange (`#FC8019`), Deep Charcoal (`#1C1C28`), White cards, Clean Sans font (Inter/Poppins). Keep each slide visual and scannable.
> **Important:** Replace `[X%]` placeholders with numbers from your quick campus survey/interviews (competition requires at least 1 form of primary campus validation!).

---

## Slide 1 — Campus Insight: The Student Food Affordability & Coordination Gap

**Headline:** *College students don’t skip Swiggy because of cravings — they skip it because of hidden fees, solo ordering friction, and break-time mess closures.*

**Left Column — Primary Campus Research** *(Fill with your real survey/interview numbers!)*
- **Survey / Interviews:** `n = [40–60]` hostel & PG students across `[Your College Name]`
- **`[X%]`** abandon a cart when checkout jumps ₹25–₹45 above the menu price
- **`[X%]`** order food with roommates/friends at least **2×/week**, coordinating manually on WhatsApp
- **`[X%]`** struggle to find affordable meals during **semester breaks/vacations** when hostel messes shut down
- **Direct Student Quote:** *“If a ₹80 rajma chawal costs ₹122 after delivery & fees, I walk to the tapri instead.”*

**Right Column — Core Unmet Needs (Visual 3-Pillar Cards)**
1. **Price Anxiety** — Daily food budgets hover around ₹80–₹120/meal, but menus hide true payable cost.
2. **Group Friction** — Splitting bills & tracking UPI payments after pooling hostel orders is messy.
3. **Zero Predictability** — No flexible monthly student meal pass with holiday pause or vacation hostel coverage.

**Footer:** *Why Swiggy?* Swiggy already owns the restaurant network, last-mile fleet, Dineout, and MCP infrastructure — turning unmet campus demand into high-frequency loyalty.

---

## Slide 2 — Proposed Solution: Swiggy Campus (Built on Swiggy MCP)

**Headline:** *One native student experience inside Swiggy — zero new fleet, 4 tightly integrated modules.*

**4-Card Feature Grid (Add screenshots from the live prototype!)**

1. **TruePrice™ Budget Finder** *(Under ₹50 / ₹100 / ₹150 / ₹200)*
   - Shows final all-inclusive price (delivery + packaging + GST − campus coupon) upfront.
   - Ranks meals by **Quantity/₹, kcal/₹, and Protein/₹** — zero checkout sticker shock.

2. **Campus AI Recommender & Assistant**
   - Personalizes by past orders, daily budget, diet, protein goals & live IST meal window (incl. Late-Night Study Fuel).
   - Conversational craving assistant orchestrated via **Swiggy MCP (`mcp.swiggy.com/food`)** JSON-RPC 2.0 tool calls.

3. **Hostel SquadCart** *(QR Group Order + Auto Bill Split)*
   - One student starts a pool; roommates scan a **QR code** to add items live (Socket.IO).
   - Automatically splits food + proportional GST + shared delivery fee with **UPI links** & solo-vs-group savings.

4. **Swiggy MessPass** *(Monthly Subscription + Vacation Mode)*
   - **₹2,000 / 20 meals** (₹100/meal all-inclusive) + Weekly Sprint & High-Protein editions.
   - **Holiday Pause** auto-extends expiry; **Vacation Hostel Mode** unlocks break-open kitchens when messes close.

---

## Slide 3 — User Journey & Ecosystem Experience

**Headline:** *From craving to hostel-gate drop in under 60 seconds — winning for students, kitchens, and riders.*

**Horizontal Journey Flow (Student Story: Arjun, Aravali Hostel Block C)**
1. **Sign In (OAuth 2.0 / Swiggy PKCE)** → Preferences & order history loaded securely.
2. **Discover (TruePrice™ + AI)** → Enters **₹100** budget → sees **Rajma Chawal (₹88 all-incl., 480g, 94% match)** via Swiggy MCP.
3. **Pool (SquadCart QR)** → Shares `#ARV204` QR on hostel WhatsApp → 3 friends join live → delivery fee drops **₹26 → ₹9/student**, **₹129 saved** total.
4. **Subscribe (MessPass)** → Redeems lunch credit at **₹0 extra**; pauses 5 days for semester break with automatic validity extension.

**3-Stakeholder Value Strip**
- **Students:** Transparent ₹ prices, instant UPI split, flexible meal savings.
- **Partner Kitchens:** Predictable batched lunch/dinner demand (lower wastage, steady vacation-time revenue).
- **Delivery Partners:** Single drop-point hostel gate deliveries → **higher orders/hour & lower idle travel**.

**Visual:** Embed screenshot of **SquadCart QR + Auto Bill Split** and **Live MCP Inspector Drawer**.

---

## Slide 4 — Business Impact & Unit Economics

**Headline:** *Turning low-margin solo student carts into profitable, high-retention recurring revenue.*

**Left — Key Illustrative Pilot Projections (5,000-student campus)** *(Note: clearly label as illustrative simulation from the app's Business Impact Simulator)*
- **MessPass Adoption (18% = 900 students):** **₹18.0L / month** predictable recurring MRR (`₹2,000 × 900`)
- **Hostel Batching (32% pooled orders):** **~₹18 saved per order** in last-mile delivery cost → **₹1.7L+ / month** logistics savings
- **Order Frequency Lift:** Higher conversion on sub-₹120 orders + **40% lower churn** via pause-instead-of-cancel subscription design
- **Estimated Total Incremental GMV:** **₹46.4L / month** per large campus (from in-app simulator)

**Right — Strategic Ecosystem Flywheel**
- **Lower CAC:** Viral QR SquadCart invites pull non-users onto Swiggy organically.
- **Cross-sell Bridge:** Graduating MessPass students convert naturally to **Swiggy One** & **Dineout**.
- **AI + MCP Moat:** Live budget/habit telemetry improves personalization across Swiggy Food & Instamart.

---

## Slide 5 — Execution Plan, Tech Architecture & Roadmap

**Headline:** *Production-ready MERN + Swiggy MCP architecture — pilot in 4 weeks, scale to 200+ campuses.*

**Top — 3-Phase Rollout Timeline**
- **Phase 1: Campus Pilot (Weeks 1–4)** — 2 hostel blocks, 5 campus-gate kitchens, 200 beta students (`MessPass` + `SquadCart` QR waves). *Est. Cost: ₹1.5–2L (incentives + QR standees).*
- **Phase 2: Campus Expansion (Months 2–4)** — 25 Tier-1/2 campuses, live **Swiggy MCP OAuth 2.1**, automated hostel dispatch waves, vacation-term launches.
- **Phase 3: National Scale (Months 5–12)** — 200+ campuses, Redis-backed horizontal Socket.IO scaling, Instamart late-night snack bundling & Dineout squad perks.

**Middle — Technical Feasibility Snapshot**
- **Stack:** MongoDB / Mongoose • Express.js • React 18 + Vite • Node.js • Socket.IO • Redis
- **Auth & MCP:** Google/GitHub OAuth 2.0 • Swiggy OAuth 2.1 + PKCE (`S256`) • JSON-RPC 2.0 MCP adapter (6 tools)
- **DevOps:** Multi-stage Docker + Compose + GitHub Actions CI/CD + Render/Railway Blueprints

**Bottom — Key Risks & Success Metrics**
- **Risks → Mitigations:** *Thin unit margins* → batching + campus-partner combos | *Abuse/unpaid splits* → upfront lock & UPI settle | *Vacation drop-off* → opt-in Vacation Hostel Pass.
- **North-Star KPIs:** Cart-to-order conversion • Orders per rider drop • MessPass renewal % • SquadCart viral K-factor • Avg TruePrice saving/student.
