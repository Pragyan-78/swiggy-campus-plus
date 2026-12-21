import React, { useEffect, useState, useCallback } from 'react';
import {
  Sparkles,
  Search,
  SlidersHorizontal,
  IndianRupee,
  SunMedium,
  Moon,
  Palmtree,
  Users,
  CalendarCheck,
  TrendingDown,
} from 'lucide-react';
import { apiRequest } from '../lib/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useMcp } from '../context/McpContext.jsx';
import MealCard from '../components/MealCard.jsx';

const BUDGET_PRESETS = [
  { label: 'Under ₹50', value: 50, tag: 'Pocket' },
  { label: 'Under ₹100', value: 100, tag: 'Popular' },
  { label: 'Under ₹150', value: 150, tag: 'Full Meal' },
  { label: 'Under ₹200', value: 200, tag: 'Feast' },
];

const SORT_MODES = [
  { id: 'value', label: 'Max Value (Qty/₹)' },
  { id: 'cheapest', label: 'Cheapest Total' },
  { id: 'fastest', label: 'Nearest & Fastest' },
  { id: 'protein', label: 'Protein / ₹' },
];

export default function DiscoverPage({ onNavigate, onOrderMeal, onAddToGroup, orderingSku }) {
  const { user } = useAuth();
  const { refreshMcp } = useMcp();

  const [budget, setBudget] = useState(100);
  const [diet, setDiet] = useState('all');
  const [sort, setSort] = useState('value');
  const [vacationOnly, setVacationOnly] = useState(false);
  const [search, setSearch] = useState('');

  const [aiData, setAiData] = useState({ mealWindow: null, recommendations: [], avgPastSpend: 100 });
  const [meals, setMeals] = useState([]);
  const [loadingMeals, setLoadingMeals] = useState(true);
  const [loadingAi, setLoadingAi] = useState(true);

  const fetchMeals = useCallback(async () => {
    setLoadingMeals(true);
    try {
      const qs = new URLSearchParams({
        budget: String(budget),
        diet,
        sort,
        vacation: String(vacationOnly),
        ...(search.trim() ? { q: search.trim() } : {}),
      });
      const res = await apiRequest(`/api/meals?${qs.toString()}`);
      setMeals(res.meals || []);
      refreshMcp();
    } catch {
      setMeals([]);
    } finally {
      setLoadingMeals(false);
    }
  }, [budget, diet, sort, vacationOnly, search, refreshMcp]);

  const fetchAi = useCallback(async () => {
    setLoadingAi(true);
    try {
      const qs = new URLSearchParams({
        budget: String(Math.max(budget, 100)),
        diet,
        vacation: String(vacationOnly),
      });
      const res = await apiRequest(`/api/ai/recommendations?${qs.toString()}`);
      setAiData(res);
    } catch {
      // silent
    } finally {
      setLoadingAi(false);
    }
  }, [budget, diet, vacationOnly]);

  useEffect(() => {
    const t = setTimeout(fetchMeals, 180);
    return () => clearTimeout(t);
  }, [fetchMeals]);

  useEffect(() => {
    fetchAi();
  }, [fetchAi, user]);

  const isNight = aiData.mealWindow?.id === 'late-night' || aiData.mealWindow?.id === 'dinner';

  return (
    <div className="space-y-8">
      {/* Hero Banner */}
      <section className="relative rounded-3xl bg-gradient-to-br from-ink via-[#26263A] to-[#3A2218] text-white p-6 md:p-8 overflow-hidden shadow-lg">
        <div className="absolute -right-10 -top-10 w-64 h-64 rounded-full bg-swiggy-500/25 blur-3xl pointer-events-none" />
        <div className="absolute right-12 bottom-0 text-[120px] opacity-10 select-none pointer-events-none hidden lg:block">
          🍛
        </div>

        <div className="relative z-10 max-w-2xl space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-xs font-semibold">
            {isNight ? <Moon className="w-3.5 h-3.5 text-amber-300" /> : <SunMedium className="w-3.5 h-3.5 text-amber-300" />}
            <span>{aiData.mealWindow?.label || 'Campus Meal Window'}</span>
            <span className="text-white/40">•</span>
            <span className="text-swiggy-200">Swiggy Food for Thought 2.0</span>
          </div>

          <h1 className="text-2xl md:text-4xl font-extrabold leading-tight tracking-tight">
            Eat better on campus.
            <br />
            <span className="text-swiggy-500">Zero surprise checkout fees.</span>
          </h1>

          <p className="text-sm text-slate-300 max-w-xl">
            Every price shown is <strong className="text-white">TruePrice™ all-inclusive</strong> (delivery + packaging + GST − campus coupon). Pool orders with hostel mates, lock ₹100/meal passes, or let Campus AI pick for your budget.
          </p>

          {/* Quick Action Pills */}
          <div className="flex flex-wrap gap-2 pt-1">
            <button
              onClick={() => onNavigate('group')}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-swiggy-500 hover:bg-swiggy-600 text-white text-xs font-bold shadow transition"
            >
              <Users className="w-4 h-4" />
              Hostel SquadCart (Split Bill)
            </button>
            <button
              onClick={() => onNavigate('pass')}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white border border-white/20 text-xs font-bold transition"
            >
              <CalendarCheck className="w-4 h-4 text-emerald-300" />
              ₹2,000 MessPass (20 Meals)
            </button>
          </div>
        </div>
      </section>

      {/* Budget TruePrice Finder Control Panel */}
      <section className="bg-white rounded-3xl border border-slate-200/80 shadow-card p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-extrabold text-ink flex items-center gap-2">
              <IndianRupee className="w-5 h-5 text-swiggy-500" />
              Daily Budget Meal Finder
              <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                All-inclusive TruePrice™
              </span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Enter your real budget — we include delivery charges, packaging, GST & auto-apply the best campus coupon.
            </p>
          </div>

          {/* Search */}
          <div className="relative w-full md:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search rajma, dosa, biryani..."
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-100 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-swiggy-500"
            />
          </div>
        </div>

        {/* Preset Pills + Custom Slider */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
          <div className="lg:col-span-7 flex flex-wrap gap-2">
            {BUDGET_PRESETS.map((preset) => {
              const active = budget === preset.value;
              return (
                <button
                  key={preset.value}
                  onClick={() => setBudget(preset.value)}
                  className={`px-4 py-2 rounded-xl text-xs font-bold border transition flex items-center gap-1.5 ${
                    active
                      ? 'bg-swiggy-500 text-white border-swiggy-500 shadow-sm'
                      : 'bg-white text-ink border-slate-200 hover:border-swiggy-400'
                  }`}
                >
                  <span>{preset.label}</span>
                  <span
                    className={`text-[10px] px-1.5 py-0.5 rounded-full ${
                      active ? 'bg-white/25 text-white' : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    {preset.tag}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="lg:col-span-5 flex items-center gap-3 bg-slate-50 px-4 py-2.5 rounded-xl border border-slate-200/80">
            <span className="text-[11px] font-bold text-slate-500 whitespace-nowrap">Max ₹{budget}</span>
            <input
              type="range"
              min="40"
              max="220"
              step="5"
              value={budget}
              onChange={(e) => setBudget(Number(e.target.value))}
              className="w-full accent-[#FC8019]"
            />
            <span className="text-[11px] font-bold text-slate-400">₹220</span>
          </div>
        </div>

        {/* Secondary Filters Row */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-bold text-slate-400 flex items-center gap-1">
              <SlidersHorizontal className="w-3.5 h-3.5" /> Diet:
            </span>
            {['all', 'veg', 'egg', 'non-veg'].map((d) => (
              <button
                key={d}
                onClick={() => setDiet(d)}
                className={`px-3 py-1 rounded-lg text-xs font-semibold capitalize transition ${
                  diet === d ? 'bg-ink text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {d === 'all' ? 'All' : d}
              </button>
            ))}

            <button
              onClick={() => setVacationOnly((v) => !v)}
              className={`ml-1 flex items-center gap-1 px-3 py-1 rounded-lg text-xs font-semibold border transition ${
                vacationOnly
                  ? 'bg-teal-600 text-white border-teal-600'
                  : 'bg-teal-50 text-teal-700 border-teal-200 hover:bg-teal-100'
              }`}
            >
              <Palmtree className="w-3.5 h-3.5" />
              Open in Vacation
            </button>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[11px] font-bold text-slate-400">Sort:</span>
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="text-xs font-semibold bg-slate-100 border border-slate-200 rounded-lg px-2.5 py-1.5 text-ink focus:outline-none focus:ring-2 focus:ring-swiggy-500"
            >
              {SORT_MODES.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {/* AI Personalized Recommendations */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-extrabold text-ink flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-indigo-600" />
              Picked for You by Campus AI
            </h2>
            <p className="text-xs text-slate-500">
              Ranked using your avg spend (₹{aiData.avgPastSpend}), diet, order history & current time window ({aiData.mealWindow?.label || 'now'}).
            </p>
          </div>
        </div>

        {loadingAi ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-56 rounded-2xl bg-slate-200/70 animate-pulse" />
            ))}
          </div>
        ) : aiData.recommendations?.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {aiData.recommendations.slice(0, 3).map((meal) => (
              <MealCard
                key={`ai-${meal.sku}`}
                meal={meal}
                showAiBadge
                ordering={orderingSku === meal.sku}
                onOrder={(m) => onOrderMeal(m, 'ai-pick')}
                onAddToGroup={onAddToGroup}
              />
            ))}
          </div>
        ) : null}
      </section>

      {/* All Meals Matching TruePrice Budget */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-extrabold text-ink flex items-center gap-2">
            <TrendingDown className="w-5 h-5 text-emerald-600" />
            Meals Within ₹{budget} TruePrice
            <span className="text-xs font-bold bg-slate-200 text-slate-700 px-2 py-0.5 rounded-full">
              {meals.length} found
            </span>
          </h2>
        </div>

        {loadingMeals ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-56 rounded-2xl bg-slate-200/70 animate-pulse" />
            ))}
          </div>
        ) : meals.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center space-y-2">
            <div className="text-3xl">🍽️</div>
            <h3 className="font-bold text-ink">No meals strictly under ₹{budget} with current filters</h3>
            <p className="text-xs text-slate-500">Try sliding budget up to ₹100 or switching diet filter to All.</p>
            <button
              onClick={() => {
                setBudget(100);
                setDiet('all');
                setSearch('');
              }}
              className="mt-2 px-4 py-2 rounded-xl bg-swiggy-500 text-white text-xs font-bold"
            >
              Reset to Under ₹100
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {meals.map((meal) => (
              <MealCard
                key={meal.sku}
                meal={meal}
                ordering={orderingSku === meal.sku}
                onOrder={(m) => onOrderMeal(m, 'budget-finder')}
                onAddToGroup={onAddToGroup}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
