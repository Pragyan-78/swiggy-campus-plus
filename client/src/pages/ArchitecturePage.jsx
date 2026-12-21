import React, { useState } from 'react';
import { Cpu, ShieldCheck, Server, Database, Terminal, TrendingUp, Layers, GitBranch, Container } from 'lucide-react';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip } from 'recharts';

const SLIDES_MAP = [
  {
    slide: 'Slide 1 — Campus Insight',
    title: 'Checkout sticker shock & coordination friction',
    detail: 'Students budget ₹80–₹120/meal, abandon solo carts over ₹30+ fees, and struggle splitting hostel group bills on WhatsApp.',
  },
  {
    slide: 'Slide 2 — Proposed Solution',
    title: 'Swiggy Campus: 4 integrated modules',
    detail: 'TruePrice™ Budget Finder + Campus AI Ranker + Hostel SquadCart (QR & auto-split) + MessPass (₹2,000/20 meals + Vacation Mode).',
  },
  {
    slide: 'Slide 3 — User Journey & MCP',
    title: 'End-to-end working prototype',
    detail: 'OAuth 2.0/2.1 PKCE login → discover TruePrice meals via Swiggy MCP → pool with roommates in real time (Socket.IO) → redeem MessPass.',
  },
  {
    slide: 'Slide 4 — Business Impact',
    title: 'Higher order frequency + lower last-mile cost',
    detail: 'Batched hostel drops reduce rider cost per order by ~55%, while MessPass locks predictable monthly recurring GMV & retention.',
  },
  {
    slide: 'Slide 5 — Execution & Scale',
    title: 'Pilot 5 campuses → Scale to 200+ colleges',
    detail: 'Containerized MERN + Redis + MongoDB Atlas + CI/CD ready. Zero new fleet needed — plugs into Swiggy Food & Dineout MCP.',
  },
];

export default function ArchitecturePage() {
  const [students, setStudents] = useState(5000);
  const [passAdoption, setPassAdoption] = useState(18);
  const [groupOrderRate, setGroupOrderRate] = useState(32);

  // Unit economics simulator (illustrative campus projection)
  const monthlyPassUsers = Math.round(students * (passAdoption / 100));
  const passMrrLakhs = ((monthlyPassUsers * 2000) / 100000).toFixed(2);
  const monthlyBatchedOrders = Math.round(students * (groupOrderRate / 100) * 6);
  const deliveryCostSavedLakhs = ((monthlyBatchedOrders * 18) / 100000).toFixed(2);
  const totalIncrementalGmvLakhs = (
    Number(passMrrLakhs) +
    (students * 0.45 * 12 * 105) / 100000
  ).toFixed(1);

  const growthData = [1, 2, 3, 4, 5, 6].map((m) => ({
    month: `M${m}`,
    GMV: Number((Number(totalIncrementalGmvLakhs) * (0.3 + m * 0.14)).toFixed(1)),
    PassUsers: Math.round(monthlyPassUsers * (0.28 + m * 0.14)),
  }));

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-extrabold text-ink flex items-center gap-2">
          <Cpu className="w-6 h-6 text-swiggy-500" />
          System Design, DevOps & Business Impact
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Interactive architecture blueprint & live unit-economics simulator aligned to Swiggy Food for Thought 2.0 rubric.
        </p>
      </div>

      {/* System Architecture Layers */}
      <section className="bg-white rounded-3xl border border-slate-200/80 shadow-card p-6 space-y-4">
        <h2 className="font-extrabold text-base text-ink flex items-center gap-2">
          <Layers className="w-5 h-5 text-swiggy-500" />
          MERN + Swiggy MCP Architecture
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-5 gap-3 text-xs">
          {[
            {
              title: 'Client Layer',
              icon: Server,
              color: 'bg-orange-50 border-swiggy-200 text-swiggy-700',
              items: ['React 18 + Vite', 'Tailwind Mobile-First', 'QR Code Generator', 'Socket.IO Client', 'Recharts Dashboards'],
            },
            {
              title: 'Security & Auth',
              icon: ShieldCheck,
              color: 'bg-blue-50 border-blue-200 text-blue-700',
              items: ['Google OAuth 2.0', 'GitHub OAuth 2.0', 'Swiggy OAuth 2.1 PKCE', 'HttpOnly JWT Cookies', 'Helmet + Rate Limit'],
            },
            {
              title: 'API & Realtime',
              icon: Cpu,
              color: 'bg-indigo-50 border-indigo-200 text-indigo-700',
              items: ['Express.js REST API', 'Zod Validation', 'Socket.IO Rooms', 'TruePrice™ Engine', 'AI Multi-Factor Ranker'],
            },
            {
              title: 'Swiggy MCP',
              icon: Terminal,
              color: 'bg-emerald-50 border-emerald-200 text-emerald-700',
              items: ['JSON-RPC 2.0 Client', 'mcp.swiggy.com/food', '6 Registered Tools', 'Live Inspector UI', 'Simulated Fallback'],
            },
            {
              title: 'Data & DevOps',
              icon: Database,
              color: 'bg-slate-100 border-slate-300 text-ink',
              items: ['MongoDB + Mongoose', 'Redis (Pub/Sub ready)', 'Multi-stage Docker', 'GitHub Actions CI/CD', 'Render / Railway Blueprint'],
            },
          ].map((col) => {
            const Icon = col.icon;
            return (
              <div key={col.title} className={`rounded-2xl border p-3.5 space-y-2 ${col.color}`}>
                <div className="font-extrabold flex items-center gap-1.5">
                  <Icon className="w-4 h-4" />
                  {col.title}
                </div>
                <ul className="space-y-1 text-[11px] font-medium opacity-90">
                  {col.items.map((it) => (
                    <li key={it}>• {it}</li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>

        {/* DevOps Strip */}
        <div className="flex flex-wrap gap-2 pt-2">
          {[
            { icon: Container, text: 'Dockerfile + docker-compose.yml (app + mongo:7 + redis:7)' },
            { icon: GitBranch, text: '.github/workflows/ci-cd.yml (test + build + docker check)' },
            { icon: Server, text: 'render.yaml & railway.json & nginx.conf included' },
          ].map((d) => {
            const Icon = d.icon;
            return (
              <span key={d.text} className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 text-slate-700 text-[11px] font-semibold">
                <Icon className="w-3.5 h-3.5 text-swiggy-500" />
                {d.text}
              </span>
            );
          })}
        </div>
      </section>

      {/* Live Business Impact Simulator */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 bg-white rounded-3xl border border-slate-200/80 shadow-card p-6 space-y-4">
          <h2 className="font-extrabold text-base text-ink flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-emerald-600" />
            Business Impact Simulator
          </h2>
          <p className="text-[11px] text-slate-500">
            Slide adoption assumptions (illustrative campus pilot model) to project Swiggy&apos;s monthly opportunity.
          </p>

          <div className="space-y-3">
            <label className="block text-xs font-semibold text-ink">
              Active Students on Campus: <strong className="text-swiggy-600">{students.toLocaleString('en-IN')}</strong>
              <input
                type="range"
                min="1000"
                max="25000"
                step="500"
                value={students}
                onChange={(e) => setStudents(Number(e.target.value))}
                className="w-full accent-[#FC8019] mt-1"
              />
            </label>

            <label className="block text-xs font-semibold text-ink">
              MessPass Monthly Adoption: <strong className="text-emerald-600">{passAdoption}%</strong>
              <input
                type="range"
                min="5"
                max="40"
                step="1"
                value={passAdoption}
                onChange={(e) => setPassAdoption(Number(e.target.value))}
                className="w-full accent-emerald-600 mt-1"
              />
            </label>

            <label className="block text-xs font-semibold text-ink">
              Orders Pooled via SquadCart: <strong className="text-indigo-600">{groupOrderRate}%</strong>
              <input
                type="range"
                min="10"
                max="60"
                step="2"
                value={groupOrderRate}
                onChange={(e) => setGroupOrderRate(Number(e.target.value))}
                className="w-full accent-indigo-600 mt-1"
              />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-2.5 pt-2">
            <div className="p-3 rounded-2xl bg-orange-50 border border-swiggy-200">
              <div className="text-[10px] font-semibold text-swiggy-700">Recurring MessPass MRR</div>
              <div className="text-xl font-black text-ink">₹{passMrrLakhs}L</div>
            </div>
            <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200">
              <div className="text-[10px] font-semibold text-emerald-700">Delivery Savings / mo</div>
              <div className="text-xl font-black text-ink">₹{deliveryCostSavedLakhs}L</div>
            </div>
            <div className="p-3 rounded-2xl bg-indigo-50 border border-indigo-200 col-span-2">
              <div className="text-[10px] font-semibold text-indigo-700">Projected Monthly Incremental Campus GMV</div>
              <div className="text-2xl font-black text-ink">₹{totalIncrementalGmvLakhs} Lakhs / month</div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 bg-white rounded-3xl border border-slate-200/80 shadow-card p-6 space-y-3">
          <h3 className="font-extrabold text-sm text-ink">6-Month Campus Rollout Curve (GMV in ₹ Lakhs)</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={growthData}>
                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Area type="monotone" dataKey="GMV" stroke="#FC8019" fill="#FFE4CE" strokeWidth={2.5} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <p className="text-[11px] text-slate-400">
            Note: Illustrative simulation based on ₹2,000 MessPass, ~₹18 saved per batched hostel order, and 12 orders/month active student baseline. Replace with your primary campus survey data in the pitch deck.
          </p>
        </div>
      </section>

      {/* 5-Slide Pitch Deck Map */}
      <section className="bg-white rounded-3xl border border-slate-200/80 shadow-card p-6 space-y-4">
        <h2 className="font-extrabold text-base text-ink">5-Slide Submission Alignment</h2>
        <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
          {SLIDES_MAP.map((s) => (
            <div key={s.slide} className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1.5">
              <div className="text-[10px] font-bold uppercase tracking-wider text-swiggy-600">{s.slide}</div>
              <div className="font-bold text-xs text-ink">{s.title}</div>
              <p className="text-[11px] text-slate-600 leading-relaxed">{s.detail}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
