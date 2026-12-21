import React, { useEffect, useState, useCallback } from 'react';
import {
  Sparkles,
  Search,
  IndianRupee,
  SunMedium,
  Moon,
  Palmtree,
  Users,
  CalendarCheck,
  TrendingDown,
  Trophy,
  Flame,
  Heart,
  Utensils,
  Zap,
  MapPin,
} from 'lucide-react';
import { apiRequest } from '../lib/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useMcp } from '../context/McpContext.jsx';
import { useCart } from '../context/CartContext.jsx';
import { NIT_SILCHAR_HOSTELS } from '../lib/hostels.js';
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

const FOOD_CATEGORIES = [
  { id: '', label: 'All Deals', image: '/images/hero-campus.jpg' },
  { id: 'biryani', label: 'Biryani', image: '/images/biryani.jpg' },
  { id: 'thali', label: 'Thali', image: '/images/paneer-thali.jpg' },
  { id: 'rajma', label: 'Rajma Bowl', image: '/images/rajma-chawal.jpg' },
  { id: 'dosa', label: 'Dosa & Idli', image: '/images/masala-dosa.jpg' },
  { id: 'roll', label: 'Rolls', image: '/images/kathi-roll.jpg' },
  { id: 'bowl', label: 'Protein Bowl', image: '/images/protein-bowl.jpg' },
  { id: 'maggi', label: 'Maggi & Chai', image: '/images/maggi-chai.jpg' },
  { id: 'chole', label: 'Chole', image: '/images/chole-chawal.jpg' },
  { id: 'egg', label: 'Egg Curry', image: '/images/egg-curry.jpg' },
];

export default function DiscoverPage({ onNavigate, onAddToGroup, onToast }) {
  const { user, selectedHostel, setSelectedHostel } = useAuth();
  const { refreshMcp } = useMcp();
  const { favorites } = useCart();

  const [budget, setBudget] = useState(150);
  const [diet, setDiet] = useState('all');
  const [sort, setSort] = useState('value');
  const [vacationOnly, setVacationOnly] = useState(false);
  const [favOnly, setFavOnly] = useState(false);
  const [search, setSearch] = useState('');
  const [activeCat, setActiveCat] = useState('');

  const [aiData, setAiData] = useState({ mealWindow: null, recommendations: [], avgPastSpend: 100 });
  const [meals, setMeals] = useState([]);
  const [rewards, setRewards] = useState(null);
  const [loadingMeals, setLoadingMeals] = useState(true);
  const [loadingAi, setLoadingAi] = useState(true);

  const fetchMeals = useCallback(async () => {
    setLoadingMeals(true);
    try {
      const effectiveQ = search.trim() || activeCat;
      const qs = new URLSearchParams({
        budget: String(budget),
        diet,
        sort,
        vacation: String(vacationOnly),
        ...(effectiveQ ? { q: effectiveQ } : {}),
      });
      const res = await apiRequest(`/api/meals?${qs.toString()}`);
      setMeals(res.meals || []);
      refreshMcp();
    } catch {
      setMeals([]);
    } finally {
      setLoadingMeals(false);
    }
  }, [budget, diet, sort, vacationOnly, search, activeCat, refreshMcp]);

  const fetchAi = useCallback(async () => {
    setLoadingAi(true);
    try {
      const qs = new URLSearchParams({
        budget: String(Math.max(budget, 120)),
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
    const t = setTimeout(fetchMeals, 150);
    return () => clearTimeout(t);
  }, [fetchMeals]);

  useEffect(() => {
    fetchAi();
  }, [fetchAi, user]);

  useEffect(() => {
    apiRequest('/api/rewards')
      .then((d) => setRewards(d))
      .catch(() => {});
  }, []);

  const displayedMeals = favOnly ? meals.filter((m) => favorites.includes(m.sku)) : meals;
  const isNight = aiData.mealWindow?.id === 'late-night' || aiData.mealWindow?.id === 'dinner';

  return (
    <div className="space-y-8">
      {/* Editorial Photo Hero Banner (Swiggy-style) */}
      <section className="relative rounded-[28px] overflow-hidden shadow-lg min-h-[260px] md:min-h-[300px] flex items-center">
        <img
          src="/images/hero-campus.jpg"
          alt="Campus Indian Food Spread"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#02060C]/95 via-[#02060C]/78 to-[#FC8019]/35" />

        <div className="relative z-10 p-6 md:p-10 max-w-2xl space-y-4 text-white">
          <div className="inline-flex flex-wrap items-center gap-2 px-3 py-1 rounded-full bg-white/15 backdrop-blur border border-white/20 text-[11px] font-bold">
            {isNight ? <Moon className="w-3.5 h-3.5 text-amber-300" /> : <SunMedium className="w-3.5 h-3.5 text-amber-300" />}
            <span>{aiData.mealWindow?.label || 'Campus Dining'}</span>
            <span className="opacity-40">•</span>
            <span className="text-swiggy-200">NIT Silchar Campus</span>
          </div>

          {/* Mobile / Hero quick NIT Silchar Hostel Dropdown */}
          <div className="flex items-center gap-2 bg-white/15 backdrop-blur border border-white/25 rounded-xl px-3 py-2 w-fit max-w-full">
            <MapPin className="w-4 h-4 text-swiggy-500 shrink-0" />
            <span className="text-[11px] font-bold text-slate-200 whitespace-nowrap">Deliver to:</span>
            <select
              aria-label="Deliver to NIT Silchar Hostel"
              value={selectedHostel}
              onChange={(e) => {
                setSelectedHostel(e.target.value);
                onToast?.(`Delivery hostel switched to ${e.target.value}`);
              }}
              className="bg-transparent text-white text-xs font-extrabold focus:outline-none cursor-pointer pr-1"
            >
              {NIT_SILCHAR_HOSTELS.map((group) => (
                <optgroup key={group.group} label={`NIT Silchar — ${group.group}`} className="text-ink">
                  {group.options.map((h) => (
                    <option key={h.value} value={h.value} className="text-ink">
                      {h.label}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </div>

          <h1 className="text-3xl md:text-[42px] font-extrabold leading-[1.08] tracking-tight">
            Order smart on campus.
            <br />
            <span className="text-swiggy-500">Zero surprise fees.</span>
          </h1>

          <p className="text-xs md:text-sm text-slate-200 max-w-xl leading-relaxed">
            Every price shown is <strong className="text-white">TruePrice™ all-inclusive</strong> (delivery + packaging + GST − campus coupon). Pool hostel orders via QR, lock ₹100/meal passes, or book Dineout squads.
          </p>

          <div className="flex flex-wrap gap-2.5 pt-1">
            <button
              onClick={() => onNavigate('group')}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-swiggy-500 hover:bg-swiggy-600 text-white text-xs font-extrabold shadow-md transition active:scale-95"
            >
              <Users className="w-4 h-4" />
              Hostel SquadCart (Split Bill)
            </button>
            <button
              onClick={() => onNavigate('pass')}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white text-ink hover:bg-orange-50 text-xs font-extrabold shadow transition"
            >
              <CalendarCheck className="w-4 h-4 text-swiggy-500" />
              ₹2,000 MessPass
            </button>
            <button
              onClick={() => onNavigate('dineout')}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/25 text-xs font-bold backdrop-blur transition"
            >
              <Utensils className="w-4 h-4 text-emerald-300" />
              Dineout 25% Off
            </button>
          </div>
        </div>

        {/* Floating Live Savings Badge on Desktop */}
        {rewards && (
          <div className="hidden lg:flex flex-col gap-2.5 absolute right-8 bottom-8 bg-white/95 backdrop-blur rounded-2xl p-4 shadow-float text-ink w-60 border border-white">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-swiggy-600 flex items-center gap-1">
                <Trophy className="w-3.5 h-3.5" /> Hostel Rank #{rewards.hostelRank}
              </span>
              <span className="text-[10px] font-bold bg-brandGreen-soft text-brandGreen-dark px-2 py-0.5 rounded-full flex items-center gap-1">
                <Flame className="w-3 h-3" /> {rewards.streakDays}d Streak
              </span>
            </div>
            <div className="text-lg font-extrabold leading-tight">
              ₹{rewards.dineCashBalance} <span className="text-xs font-bold text-slate-500">DineCash</span>
            </div>
            <div className="text-[11px] text-slate-600">
              {rewards.challenges[0]?.title}: {rewards.challenges[0]?.progress}/{rewards.challenges[0]?.target} done →{' '}
              <strong className="text-brandGreen">{rewards.challenges[0]?.reward}</strong>
            </div>
          </div>
        )}
      </section>

      {/* Authentic Swiggy Circular "What's on your mind?" Photo Carousel */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg md:text-xl font-extrabold text-ink tracking-tight">
            What&apos;s on your mind?
          </h2>
          {activeCat && (
            <button
              onClick={() => setActiveCat('')}
              className="text-xs font-bold text-swiggy-600 hover:underline"
            >
              Clear filter
            </button>
          )}
        </div>
        <div className="flex gap-4 overflow-x-auto no-scrollbar pb-2">
          {FOOD_CATEGORIES.map((cat) => {
            const active = activeCat === cat.id;
            return (
              <button
                key={cat.label}
                onClick={() => {
                  setActiveCat(cat.id);
                  setSearch('');
                }}
                className="flex flex-col items-center gap-2 shrink-0 group"
              >
                <div
                  className={`w-[74px] h-[74px] md:w-[86px] md:h-[86px] rounded-full overflow-hidden p-[3px] transition-all ${
                    active
                      ? 'bg-gradient-to-tr from-swiggy-500 to-amber-400 scale-105 shadow-md'
                      : 'bg-white shadow-card group-hover:scale-105'
                  }`}
                >
                  <img
                    src={cat.image}
                    alt={cat.label}
                    className="w-full h-full object-cover rounded-full"
                  />
                </div>
                <span
                  className={`text-[11px] md:text-xs font-bold whitespace-nowrap ${
                    active ? 'text-swiggy-600' : 'text-slateInk'
                  }`}
                >
                  {cat.label}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* TruePrice™ Budget Finder Bar */}
      <section className="bg-white rounded-[24px] border border-slate-200/80 shadow-card p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h2 className="text-base md:text-lg font-extrabold text-ink flex items-center gap-2">
              <IndianRupee className="w-5 h-5 text-swiggy-500" />
              Daily Budget Finder
              <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-brandGreen-soft text-brandGreen-dark border border-emerald-200">
                All-inclusive TruePrice™
              </span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Zero hidden fees — prices include delivery, packaging, GST & auto-applied student coupons.
            </p>
          </div>

          <div className="relative w-full md:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search rajma, dosa, biryani..."
              className="w-full pl-10 pr-3 py-2.5 rounded-xl bg-slate-100 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-swiggy-500"
            />
          </div>
        </div>

        {/* Budget Presets + Slider */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
          <div className="lg:col-span-7 flex flex-wrap gap-2">
            {BUDGET_PRESETS.map((preset) => {
              const active = budget === preset.value;
              return (
                <button
                  key={preset.value}
                  onClick={() => setBudget(preset.value)}
                  className={`px-4 py-2 rounded-xl text-xs font-extrabold border transition flex items-center gap-1.5 ${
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
            <span className="text-[11px] font-extrabold text-swiggy-600 whitespace-nowrap">Max ₹{budget}</span>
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

        {/* Filter Chips */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
          <div className="flex flex-wrap items-center gap-2">
            {['all', 'veg', 'egg', 'non-veg'].map((d) => (
              <button
                key={d}
                onClick={() => setDiet(d)}
                className={`px-3 py-1.5 rounded-full text-xs font-bold capitalize border transition ${
                  diet === d
                    ? 'bg-ink text-white border-ink'
                    : 'bg-white text-slateInk border-slate-200 hover:border-slate-400'
                }`}
              >
                {d === 'all' ? 'All Diets' : d}
              </button>
            ))}

            <button
              onClick={() => setVacationOnly((v) => !v)}
              className={`flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-bold border transition ${
                vacationOnly
                  ? 'bg-teal-600 text-white border-teal-600'
                  : 'bg-teal-50 text-teal-700 border-teal-200 hover:bg-teal-100'
              }`}
            >
              <Palmtree className="w-3.5 h-3.5" />
              Open in Vacation
            </button>

            <button
              onClick={() => setFavOnly((v) => !v)}
              className={`flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-bold border transition ${
                favOnly
                  ? 'bg-red-500 text-white border-red-500'
                  : 'bg-white text-slateInk border-slate-200 hover:border-red-300'
              }`}
            >
              <Heart className={`w-3.5 h-3.5 ${favOnly ? 'fill-white' : 'text-red-500'}`} />
              Saved ({favorites.length})
            </button>
          </div>

          <div className="flex items-center gap-2">
            <Zap className="w-3.5 h-3.5 text-swiggy-500" />
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="text-xs font-bold bg-slate-100 border border-slate-200 rounded-xl px-3 py-1.5 text-ink focus:outline-none focus:ring-2 focus:ring-swiggy-500"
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

      {/* AI Personalized Picks */}
      {!activeCat && !favOnly && (
        <section className="space-y-4">
          <div className="flex items-end justify-between">
            <div>
              <h2 className="text-xl font-extrabold text-ink flex items-center gap-2 tracking-tight">
                <Sparkles className="w-5 h-5 text-indigo-600" />
                Top AI Picks for You
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Ranked from your avg spend (₹{aiData.avgPastSpend}), diet, history & current time window ({aiData.mealWindow?.label || 'now'}).
              </p>
            </div>
          </div>

          {loadingAi ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-72 rounded-[22px] bg-slate-200/70 animate-pulse" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {aiData.recommendations.slice(0, 3).map((meal) => (
                <MealCard
                  key={`ai-${meal.sku}`}
                  meal={meal}
                  showAiBadge
                  onAddToGroup={onAddToGroup}
                  onToast={onToast}
                />
              ))}
            </div>
          )}
        </section>
      )}

      {/* Main Grid */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-extrabold text-ink flex items-center gap-2 tracking-tight">
            <TrendingDown className="w-5 h-5 text-brandGreen" />
            Meals Within ₹{budget} TruePrice
            <span className="text-xs font-extrabold bg-slate-200 text-slate-700 px-2.5 py-0.5 rounded-full">
              {displayedMeals.length}
            </span>
          </h2>
        </div>

        {loadingMeals ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="h-72 rounded-[22px] bg-slate-200/70 animate-pulse" />
            ))}
          </div>
        ) : displayedMeals.length === 0 ? (
          <div className="bg-white rounded-3xl border border-slate-200 p-10 text-center space-y-3">
            <img src="/images/maggi-chai.jpg" alt="No match" className="w-24 h-24 rounded-full object-cover mx-auto shadow" />
            <h3 className="font-extrabold text-base text-ink">No meals match your current filters</h3>
            <p className="text-xs text-slate-500">Try raising your budget or clearing category / saved filters.</p>
            <button
              onClick={() => {
                setBudget(150);
                setDiet('all');
                setSearch('');
                setActiveCat('');
                setFavOnly(false);
              }}
              className="px-5 py-2.5 rounded-xl bg-swiggy-500 text-white text-xs font-extrabold shadow"
            >
              Show All Deals
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {displayedMeals.map((meal) => (
              <MealCard
                key={meal.sku}
                meal={meal}
                onAddToGroup={onAddToGroup}
                onToast={onToast}
              />
            ))}
          </div>
        )}
      </section>

      {/* Campus Challenges & Hostel Leaderboard */}
      {rewards && (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 pt-2">
          <div className="lg:col-span-7 bg-white rounded-[24px] border border-slate-200/80 shadow-card p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-extrabold text-base text-ink flex items-center gap-2">
                <Flame className="w-5 h-5 text-swiggy-500" />
                Campus Streak Challenges
              </h3>
              <span className="text-xs font-extrabold text-brandGreen bg-brandGreen-soft px-2.5 py-1 rounded-full">
                Balance: ₹{rewards.dineCashBalance} DineCash
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {rewards.challenges.map((ch) => (
                <div
                  key={ch.id}
                  className={`p-3.5 rounded-2xl border space-y-2 ${
                    ch.completed
                      ? 'bg-brandGreen-soft border-emerald-200'
                      : 'bg-slate-50 border-slate-200/80'
                  }`}
                >
                  <div className="text-xs font-extrabold text-ink">{ch.title}</div>
                  <p className="text-[11px] text-slate-600 leading-snug">{ch.description}</p>
                  <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${ch.completed ? 'bg-brandGreen' : 'bg-swiggy-500'}`}
                      style={{ width: `${Math.min(100, (ch.progress / ch.target) * 100)}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-[10px] font-bold">
                    <span className="text-slate-500">
                      {ch.progress}/{ch.target}
                    </span>
                    <span className={ch.completed ? 'text-brandGreen-dark' : 'text-swiggy-600'}>
                      {ch.completed ? 'Unlocked!' : ch.reward}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 bg-gradient-to-br from-ink to-slate-800 text-white rounded-[24px] p-5 shadow-lg space-y-3">
            <h3 className="font-extrabold text-base flex items-center gap-2">
              <Trophy className="w-5 h-5 text-amber-400" />
              Hostel Squad Leaderboard
            </h3>
            <div className="space-y-2">
              {rewards.hostelLeaderboard.map((row) => (
                <div
                  key={row.hostel}
                  className={`px-3 py-2 rounded-xl flex items-center justify-between text-xs ${
                    row.isYou
                      ? 'bg-swiggy-500 text-white font-extrabold'
                      : 'bg-white/10 text-slate-200'
                  }`}
                >
                  <div className="flex items-center gap-2.5 truncate">
                    <span className="font-mono font-black w-5">#{row.rank}</span>
                    <span className="truncate">{row.hostel}</span>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="font-bold">₹{row.savedTotal.toLocaleString('en-IN')}</div>
                    <div className="text-[10px] opacity-80">{row.pooledOrders} pools</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
