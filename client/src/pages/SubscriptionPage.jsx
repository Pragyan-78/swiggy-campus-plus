import React, { useEffect, useState, useCallback } from 'react';
import {
  CalendarCheck,
  PauseCircle,
  PlayCircle,
  Palmtree,
  CheckCircle2,
  UtensilsCrossed,
  Sparkles,
  Clock,
} from 'lucide-react';
import { apiRequest } from '../lib/api.js';

export default function SubscriptionPage({ onToast }) {
  const [plans, setPlans] = useState([]);
  const [eligibleMeals, setEligibleMeals] = useState([]);
  const [sub, setSub] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const [pauseForm, setPauseForm] = useState({
    startDate: new Date(Date.now() + 86400000).toISOString().slice(0, 10),
    endDate: new Date(Date.now() + 5 * 86400000).toISOString().slice(0, 10),
    reason: 'Semester Vacation / Home Visit',
  });
  const [mealSlot, setMealSlot] = useState('lunch');

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [pRes, sRes] = await Promise.all([apiRequest('/api/subscriptions/plans'), apiRequest('/api/subscriptions/me')]);
      setPlans(pRes.plans || []);
      setEligibleMeals(pRes.eligibleMeals || []);
      setSub(sRes.subscription || null);
    } catch (err) {
      onToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [onToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleEnroll = async (plan) => {
    setBusy(true);
    try {
      const res = await apiRequest('/api/subscriptions/enroll', {
        method: 'POST',
        body: JSON.stringify({
          planId: plan.id,
          dietPreference: 'veg',
          vacationMode: Boolean(plan.vacationModeDefault),
          hostelStayConfirmed: Boolean(plan.vacationModeDefault),
        }),
      });
      setSub(res.subscription);
      onToast(`Activated ${plan.name}! Enjoy ${plan.meals} meals at ₹${plan.perMeal}/meal.`);
    } catch (err) {
      onToast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  const handlePause = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await apiRequest('/api/subscriptions/pause', {
        method: 'POST',
        body: JSON.stringify(pauseForm),
      });
      setSub(res.subscription);
      onToast(`Subscription paused! Expiry extended by +${res.extendedDays} days.`);
    } catch (err) {
      onToast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleResume = async () => {
    setBusy(true);
    try {
      const res = await apiRequest('/api/subscriptions/resume', { method: 'POST' });
      setSub(res.subscription);
      onToast('MessPass resumed — ready to redeem meals!');
    } catch (err) {
      onToast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleToggleVacation = async () => {
    if (!sub) return;
    setBusy(true);
    try {
      const next = !sub.vacationMode;
      const res = await apiRequest('/api/subscriptions/vacation-mode', {
        method: 'POST',
        body: JSON.stringify({ enabled: next }),
      });
      setSub(res.subscription);
      onToast(next ? 'Vacation Hostel Mode ON — showing break-open kitchens!' : 'Vacation Mode OFF.');
    } catch (err) {
      onToast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleRedeem = async (itemSku) => {
    setBusy(true);
    try {
      const res = await apiRequest('/api/subscriptions/redeem', {
        method: 'POST',
        body: JSON.stringify({ mealSlot, itemSku }),
      });
      setSub(res.subscription);
      onToast(`Redeemed 1 ${mealSlot} credit! Order scheduled.`);
    } catch (err) {
      onToast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return <div className="h-64 rounded-3xl bg-slate-200/70 animate-pulse" />;
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-ink flex items-center gap-2">
            <CalendarCheck className="w-6 h-6 text-swiggy-500" />
            Swiggy MessPass
            <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-orange-50 text-swiggy-600 border border-swiggy-200">
              Student Meal Subscription
            </span>
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Fixed-price ₹100 lunch & dinner combos • Pause anytime during holidays • Special Vacation Mode for students staying in hostels.
          </p>
        </div>
      </div>

      {/* Active Subscription Dashboard */}
      {sub && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Status Card */}
          <div className="lg:col-span-7 bg-gradient-to-br from-ink via-[#252538] to-[#3B2316] text-white rounded-3xl p-6 shadow-lg space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 mb-1.5">
                  <span
                    className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full ${
                      sub.status === 'active'
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40'
                        : 'bg-amber-500/20 text-amber-300 border border-amber-400/40'
                    }`}
                  >
                    {sub.status}
                  </span>
                  {sub.vacationMode && (
                    <span className="text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full bg-teal-500/25 text-teal-200 border border-teal-400/40 flex items-center gap-1">
                      <Palmtree className="w-3 h-3" /> Vacation Mode ON
                    </span>
                  )}
                </div>
                <h2 className="text-2xl font-extrabold">{sub.planName}</h2>
                <p className="text-xs text-slate-300 mt-0.5">
                  ₹{sub.perMealEffective}/meal all-inclusive • Valid till{' '}
                  <strong className="text-white">
                    {new Date(sub.validUntil).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                  </strong>
                </p>
              </div>
              <div className="text-right">
                <div className="text-3xl font-black text-swiggy-500">{sub.mealsRemaining}</div>
                <div className="text-[11px] text-slate-300">of {sub.totalMeals} left</div>
              </div>
            </div>

            {/* Progress Bar */}
            <div className="space-y-1.5">
              <div className="w-full h-3 rounded-full bg-white/10 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-swiggy-500 to-amber-400 rounded-full transition-all"
                  style={{ width: `${Math.max(4, sub.progressPct)}%` }}
                />
              </div>
              <div className="flex justify-between text-[11px] text-slate-300">
                <span>{sub.mealsUsed} meals redeemed</span>
                <span>Estimated savings: ₹{sub.estimatedSavings}</span>
              </div>
            </div>

            {/* Vacation Hostel Mode Toggle */}
            <div className="rounded-2xl bg-white/10 border border-white/15 p-3.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Palmtree className="w-5 h-5 text-teal-300 shrink-0" />
                <div>
                  <div className="text-xs font-bold">Staying in hostel during vacation?</div>
                  <div className="text-[11px] text-slate-300">
                    Prioritizes kitchens guaranteed open during campus breaks.
                  </div>
                </div>
              </div>
              <button
                onClick={handleToggleVacation}
                disabled={busy}
                className={`shrink-0 px-3.5 py-1.5 rounded-xl text-xs font-bold transition ${
                  sub.vacationMode ? 'bg-teal-400 text-ink' : 'bg-white/15 text-white hover:bg-white/25'
                }`}
              >
                {sub.vacationMode ? 'ON' : 'Enable'}
              </button>
            </div>
          </div>

          {/* Pause / Resume Control Card */}
          <div className="lg:col-span-5 bg-white rounded-3xl border border-slate-200/80 shadow-card p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-extrabold text-sm text-ink flex items-center gap-2">
                {sub.status === 'paused' ? (
                  <PlayCircle className="w-4 h-4 text-emerald-600" />
                ) : (
                  <PauseCircle className="w-4 h-4 text-amber-600" />
                )}
                Holiday Pause & Rollover
              </h3>
              <span className="text-[11px] font-semibold text-slate-500">
                {sub.totalPausedDays} days extended
              </span>
            </div>

            {sub.status === 'paused' ? (
              <div className="space-y-3">
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
                  Your MessPass is currently paused. Your expiry date has been automatically extended so zero meals expire!
                </div>
                <button
                  onClick={handleResume}
                  disabled={busy}
                  className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center justify-center gap-2"
                >
                  <PlayCircle className="w-4 h-4" /> Resume Subscription Now
                </button>
              </div>
            ) : (
              <form onSubmit={handlePause} className="space-y-2.5">
                <div className="grid grid-cols-2 gap-2">
                  <label className="text-[11px] font-semibold text-slate-500">
                    From
                    <input
                      type="date"
                      value={pauseForm.startDate}
                      onChange={(e) => setPauseForm({ ...pauseForm, startDate: e.target.value })}
                      className="mt-1 w-full px-2.5 py-1.5 rounded-lg bg-slate-100 text-xs text-ink"
                    />
                  </label>
                  <label className="text-[11px] font-semibold text-slate-500">
                    To
                    <input
                      type="date"
                      value={pauseForm.endDate}
                      onChange={(e) => setPauseForm({ ...pauseForm, endDate: e.target.value })}
                      className="mt-1 w-full px-2.5 py-1.5 rounded-lg bg-slate-100 text-xs text-ink"
                    />
                  </label>
                </div>
                <input
                  value={pauseForm.reason}
                  onChange={(e) => setPauseForm({ ...pauseForm, reason: e.target.value })}
                  placeholder="Reason (e.g., Diwali Break)"
                  className="w-full px-3 py-1.5 rounded-lg bg-slate-100 text-xs"
                />
                <button
                  type="submit"
                  disabled={busy}
                  className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold transition"
                >
                  Pause & Auto-Extend Validity
                </button>
              </form>
            )}

            {/* Pause History */}
            {sub.pauseHistory?.length > 0 && (
              <div className="pt-2 border-t border-slate-100 space-y-1">
                <div className="text-[10px] font-bold uppercase text-slate-400">Pause History</div>
                {sub.pauseHistory.slice(0, 2).map((ph) => (
                  <div key={ph._id} className="text-[11px] flex justify-between text-slate-600">
                    <span>{ph.reason}</span>
                    <span className="font-semibold text-emerald-700">+{ph.days}d</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* One-Tap Meal Credit Redemption */}
      {sub && (
        <section className="bg-white rounded-3xl border border-slate-200/80 shadow-card p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-extrabold text-base text-ink flex items-center gap-2">
                <UtensilsCrossed className="w-4 h-4 text-swiggy-500" />
                Redeem Today&apos;s Meal Credit (₹0 extra)
              </h3>
              <p className="text-xs text-slate-500">Pick your slot and a partner kitchen meal — delivered free to your hostel gate.</p>
            </div>
            <div className="flex bg-slate-100 p-1 rounded-xl">
              {['lunch', 'dinner'].map((slot) => (
                <button
                  key={slot}
                  onClick={() => setMealSlot(slot)}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-bold capitalize transition ${
                    mealSlot === slot ? 'bg-white text-swiggy-600 shadow-sm' : 'text-slate-500'
                  }`}
                >
                  {slot}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {eligibleMeals.slice(0, 4).map((m) => (
              <div key={m.sku} className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-card hover:shadow-hover transition flex flex-col justify-between">
                <div>
                  <div className="relative h-32 w-full overflow-hidden">
                    <img src={m.imageUrl || '/images/paneer-thali.jpg'} alt={m.name} className="w-full h-full object-cover" />
                    <div className="absolute inset-0 swiggy-scrim" />
                    <span className="absolute bottom-2 left-2.5 text-[10px] font-extrabold text-white bg-brandGreen px-2 py-0.5 rounded-full">
                      ₹0 with MessPass
                    </span>
                  </div>
                  <div className="p-3.5">
                    <div className="font-extrabold text-xs text-ink line-clamp-1">{m.name}</div>
                    <div className="text-[11px] text-slate-500 mt-0.5">{m.restaurantName}</div>
                    <div className="text-[10px] text-brandGreen-dark font-bold mt-1">
                      {m.portionGrams}g • {m.proteinGrams}g protein
                    </div>
                  </div>
                </div>
                <div className="px-3.5 pb-3.5">
                  <button
                    disabled={busy || sub.status === 'paused' || sub.mealsRemaining <= 0}
                    onClick={() => handleRedeem(m.sku)}
                    className="w-full py-2 rounded-xl bg-swiggy-500 hover:bg-swiggy-600 text-white text-xs font-extrabold disabled:opacity-50 transition"
                  >
                    Redeem 1 Credit
                  </button>
                </div>
              </div>
            ))}
          </div>

          {sub.redemptions?.length > 0 && (
            <div className="pt-2 border-t border-slate-100 flex flex-wrap gap-2">
              {sub.redemptions.slice(0, 4).map((r) => (
                <span key={r._id} className="inline-flex items-center gap-1.5 text-[11px] bg-slate-100 px-3 py-1 rounded-full text-slate-700">
                  <Clock className="w-3 h-3 text-swiggy-500" />
                  <strong className="capitalize">{r.mealSlot}:</strong> {r.itemName}
                </span>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Available Subscription Plans */}
      <section className="space-y-3">
        <h2 className="text-lg font-extrabold text-ink flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-swiggy-500" />
          Choose or Switch MessPass Plan
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {plans.map((plan) => {
            const isCurrent = sub?.planId === plan.id;
            return (
              <div
                key={plan.id}
                className={`rounded-3xl p-5 border flex flex-col justify-between gap-4 transition ${
                  isCurrent
                    ? 'bg-orange-50/70 border-swiggy-500 shadow-hover'
                    : plan.vacationEligible
                    ? 'bg-teal-50/50 border-teal-200 hover:shadow-card'
                    : 'bg-white border-slate-200 hover:shadow-card'
                }`}
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                        plan.vacationEligible
                          ? 'bg-teal-600 text-white'
                          : 'bg-swiggy-500 text-white'
                      }`}
                    >
                      {plan.badge}
                    </span>
                    <span className="text-[11px] font-bold text-slate-500">{plan.meals} meals</span>
                  </div>
                  <h3 className="font-extrabold text-base text-ink">{plan.name}</h3>
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-2xl font-black text-ink">₹{plan.price.toLocaleString('en-IN')}</span>
                    <span className="text-xs text-slate-400 line-through">₹{plan.originalPrice.toLocaleString('en-IN')}</span>
                  </div>
                  <div className="text-xs font-bold text-emerald-700">₹{plan.perMeal} / meal all-inclusive</div>
                  <p className="text-[11px] text-slate-600 leading-relaxed">{plan.description}</p>
                  <ul className="space-y-1.5 pt-1">
                    {plan.perks.map((perk, idx) => (
                      <li key={idx} className="flex items-start gap-1.5 text-[11px] text-slate-700">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                        <span>{perk}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  disabled={busy || isCurrent}
                  onClick={() => handleEnroll(plan)}
                  className={`w-full py-2.5 rounded-xl text-xs font-bold transition ${
                    isCurrent
                      ? 'bg-emerald-100 text-emerald-800 cursor-default'
                      : 'bg-ink hover:bg-swiggy-500 text-white'
                  }`}
                >
                  {isCurrent ? 'Current Active Plan' : `Activate ${plan.meals}-Meal Pass`}
                </button>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
