# 5-Slide Pitch Deck & 2-Minute Video Walkthrough Guide

## 5-Slide Structure (70% Evaluation Weight)

1. **Campus Insight**
   - Problem: Hostel students operate on ₹80–₹120/meal budgets, abandon carts due to hidden delivery/GST fees, struggle to coordinate & split group food orders, and face closed messes during vacations.
   - *Add your campus validation here!* (e.g., quick survey of 30–50 hostel friends showing % who abandon carts over fees and % who order together weekly).
2. **Proposed Solution: Swiggy Campus**
   - Unified ecosystem extension (Zero new logistics fleet):
     - **TruePrice™ Budget Finder** (Under ₹50 / ₹100 / ₹150 / ₹200 all-inclusive + Qty/₹ value rank)
     - **Campus AI** (Habit/budget/time-aware ranking + natural language assistant via Swiggy MCP)
     - **Hostel SquadCart** (QR invite + real-time cart + automatic fair bill split + UPI links)
     - **MessPass** (₹2,000/20 meals + holiday pause + Vacation Hostel Mode)
3. **User Journey & Experience**
   - Show screenshots of the student flow, partner kitchen volume predictability, and batched rider drops at Hostel Block Gates.
4. **Business Impact**
   - Use the **System & Impact Simulator** tab inside the app to show campus-level recurring MessPass MRR, ~55% lower rider cost per batched hostel order, and higher weekly order frequency.
5. **Execution Plan & Scalability**
   - Phase 1: 4-week pilot across 2 hostels & 5 nearby partner kitchens (zero app rebuild via MCP).
   - Phase 2: Multi-campus rollout (containerized MERN + MongoDB Atlas + Redis Pub/Sub).
   - KPIs: Cart-to-order conversion, MessPass renewal rate, orders per batched drop, student CAC reduction.

---

## 2-Minute Prototype Video Walkthrough Script (30% Weight)

- **0:00–0:15 — Intro & Auth:** Show Swiggy Campus hero, click **Sign In** → show **OAuth 2.0 + Swiggy OAuth 2.1 PKCE** modal → click Demo Login.
- **0:15–0:40 — Budget TruePrice Finder:** Toggle **Under ₹50 → Under ₹100**, expand the **All-incl. TruePrice ▼** breakdown, show **Energy/₹ & Protein** metrics, highlight **AI Picked for You** badges.
- **0:40–1:00 — AI Chat + Swiggy MCP:** Click **Ask Campus AI**, tap *"High protein dinner under ₹150"*, point out the live **MCP tool chips** (`find_budget_meals`, `apply_best_coupon`), then pop open the **MCP Inspector Drawer** briefly!
- **1:00–1:30 — Hostel SquadCart:** Switch to **SquadCart**, show the **scannable QR code**, click **Demo: Friend Joins** live to watch the **Automatic Fair Bill Split** & **Total Savings** update in real time!
- **1:30–1:50 — MessPass & Vacation Mode:** Open **MessPass**, redeem 1 lunch credit, toggle **Vacation Hostel Mode ON**, show **Holiday Pause & Auto-Extend Validity**.
- **1:50–2:00 — System Design & Impact:** Flash **System & Impact** tab showing the MERN+MCP architecture and slide the adoption slider to show GMV impact.
