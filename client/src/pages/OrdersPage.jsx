import React, { useEffect, useState, useCallback } from 'react';
import { ReceiptText, TrendingDown, ShoppingBag, Settings2, Save } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip } from 'recharts';
import { apiRequest } from '../lib/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { NIT_SILCHAR_HOSTELS } from '../lib/hostels.js';

export default function OrdersPage({ onToast }) {
  const { user, updatePreferences, setAuthModalOpen, selectedHostel, setSelectedHostel } = useAuth();
  const [orders, setOrders] = useState([]);
  const [stats, setStats] = useState({ orderCount: 0, totalSpent: 0, totalSaved: 0, avgOrder: 0 });
  const [loading, setLoading] = useState(true);
  const [prefs, setPrefs] = useState({
    diet: user?.preferences?.diet || 'veg',
    dailyBudget: user?.preferences?.dailyBudget || 120,
    highProtein: Boolean(user?.preferences?.highProtein),
    hostel: selectedHostel || user?.hostel || 'BH-9 (Mega Hostel)',
    room: user?.room || '204',
  });

  useEffect(() => {
    if (user) {
      setPrefs({
        diet: user.preferences?.diet || 'veg',
        dailyBudget: user.preferences?.dailyBudget || 120,
        highProtein: Boolean(user.preferences?.highProtein),
        hostel: selectedHostel || user.hostel || 'BH-9 (Mega Hostel)',
        room: user.room || '204',
      });
    }
  }, [user, selectedHostel]);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiRequest('/api/orders');
      setOrders(res.orders || []);
      setStats(res.stats || { orderCount: 0, totalSpent: 0, totalSaved: 0, avgOrder: 0 });
    } catch {
      // silent
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOrders();
  }, [loadOrders, user]);

  const handleSavePrefs = async (e) => {
    e.preventDefault();
    if (!user) {
      setAuthModalOpen(true);
      onToast('Sign in first to persist your AI food preferences.');
      return;
    }
    try {
      await updatePreferences({
        hostel: prefs.hostel,
        room: prefs.room,
        preferences: {
          diet: prefs.diet,
          dailyBudget: Number(prefs.dailyBudget),
          highProtein: prefs.highProtein,
        },
      });
      onToast('AI Preferences updated! Campus AI picks refreshed.');
    } catch (err) {
      onToast(err.message, 'error');
    }
  };

  const chartData = orders
    .slice(0, 7)
    .reverse()
    .map((o, idx) => ({
      label: o.itemName.split(' ').slice(0, 2).join(' ') || `Ord ${idx + 1}`,
      Paid: o.totalPaid,
      Saved: o.savedAmount,
    }));

  const SOURCE_BADGE = {
    'budget-finder': { label: 'TruePrice', cls: 'bg-orange-100 text-swiggy-700' },
    'ai-pick': { label: 'AI Pick', cls: 'bg-indigo-100 text-indigo-700' },
    'group-order': { label: 'SquadCart', cls: 'bg-emerald-100 text-emerald-700' },
    messpass: { label: 'MessPass', cls: 'bg-teal-100 text-teal-700' },
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-ink flex items-center gap-2">
          <ReceiptText className="w-6 h-6 text-swiggy-500" />
          Student Savings & Order History
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Your order history directly trains Campus AI to prioritize affordable meals matching your real habits.
        </p>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Orders', value: stats.orderCount, icon: ShoppingBag, color: 'text-ink' },
          { label: 'Total Spent', value: `₹${stats.totalSpent}`, icon: ReceiptText, color: 'text-swiggy-600' },
          { label: 'Total Saved', value: `₹${stats.totalSaved}`, icon: TrendingDown, color: 'text-emerald-600' },
          { label: 'Avg Meal Spend', value: `₹${stats.avgOrder}`, icon: Settings2, color: 'text-indigo-600' },
        ].map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div key={kpi.label} className="bg-white rounded-2xl border border-slate-200/80 shadow-card p-4">
              <div className="flex items-center justify-between text-xs text-slate-500 font-semibold">
                <span>{kpi.label}</span>
                <Icon className={`w-4 h-4 ${kpi.color}`} />
              </div>
              <div className={`text-2xl font-extrabold mt-1 ${kpi.color}`}>{kpi.value}</div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Paid vs Saved Chart */}
        <div className="lg:col-span-7 bg-white rounded-3xl border border-slate-200/80 shadow-card p-5 space-y-3">
          <h3 className="font-extrabold text-sm text-ink">Paid vs Saved per Order (₹)</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <XAxis dataKey="label" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 10 }} />
                <Tooltip />
                <Bar dataKey="Paid" fill="#FC8019" radius={[6, 6, 0, 0]} />
                <Bar dataKey="Saved" fill="#10B981" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* AI Preferences Form */}
        <form onSubmit={handleSavePrefs} className="lg:col-span-5 bg-white rounded-3xl border border-slate-200/80 shadow-card p-5 space-y-3">
          <h3 className="font-extrabold text-sm text-ink flex items-center gap-2">
            <Settings2 className="w-4 h-4 text-indigo-600" />
            AI & Hostel Preferences
          </h3>
          <p className="text-[11px] text-slate-500">
            Campus AI adapts meal rankings immediately when you tune your daily budget or diet.
          </p>

          <div className="grid grid-cols-2 gap-2.5">
            <label className="text-[11px] font-semibold text-slate-600">
              NIT Silchar Hostel
              <select
                value={prefs.hostel}
                onChange={(e) => {
                  setPrefs({ ...prefs, hostel: e.target.value });
                  setSelectedHostel(e.target.value);
                }}
                className="mt-1 w-full px-3 py-2 rounded-xl bg-slate-100 text-xs font-semibold text-ink"
              >
                {NIT_SILCHAR_HOSTELS.map((group) => (
                  <optgroup key={group.group} label={group.group}>
                    {group.options.map((h) => (
                      <option key={h.value} value={h.value}>
                        {h.label}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </label>
            <label className="text-[11px] font-semibold text-slate-600">
              Room
              <input
                value={prefs.room}
                onChange={(e) => setPrefs({ ...prefs, room: e.target.value })}
                className="mt-1 w-full px-3 py-2 rounded-xl bg-slate-100 text-xs text-ink"
              />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <label className="text-[11px] font-semibold text-slate-600">
              Diet Filter
              <select
                value={prefs.diet}
                onChange={(e) => setPrefs({ ...prefs, diet: e.target.value })}
                className="mt-1 w-full px-3 py-2 rounded-xl bg-slate-100 text-xs text-ink"
              >
                <option value="all">All</option>
                <option value="veg">Veg</option>
                <option value="egg">Eggitarian</option>
                <option value="non-veg">Non-Veg</option>
              </select>
            </label>
            <label className="text-[11px] font-semibold text-slate-600">
              Target Budget (₹)
              <input
                type="number"
                min="40"
                max="500"
                value={prefs.dailyBudget}
                onChange={(e) => setPrefs({ ...prefs, dailyBudget: Number(e.target.value) })}
                className="mt-1 w-full px-3 py-2 rounded-xl bg-slate-100 text-xs text-ink"
              />
            </label>
          </div>

          <label className="flex items-center gap-2 text-xs font-semibold text-ink bg-slate-50 px-3 py-2 rounded-xl border border-slate-200 cursor-pointer">
            <input
              type="checkbox"
              checked={prefs.highProtein}
              onChange={(e) => setPrefs({ ...prefs, highProtein: e.target.checked })}
              className="accent-[#FC8019]"
            />
            Prioritize High-Protein / Gym Meals (25g+)
          </label>

          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-ink hover:bg-swiggy-500 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition"
          >
            <Save className="w-3.5 h-3.5" /> Save Preferences
          </button>
        </form>
      </div>

      {/* Recent Orders List */}
      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-card p-5 space-y-3">
        <h3 className="font-extrabold text-sm text-ink">Recent Orders</h3>
        {loading ? (
          <div className="h-32 bg-slate-100 rounded-xl animate-pulse" />
        ) : (
          <div className="divide-y divide-slate-100">
            {orders.map((ord) => {
              const badge = SOURCE_BADGE[ord.source] || SOURCE_BADGE['budget-finder'];
              return (
                <div key={ord._id} className="py-3 flex items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-xs text-ink">{ord.itemName}</span>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${badge.cls}`}>
                        {badge.label}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {ord.restaurantName} • {new Date(ord.orderedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-extrabold text-sm text-ink">₹{ord.totalPaid}</div>
                    {ord.savedAmount > 0 && (
                      <div className="text-[10px] font-bold text-emerald-600">Saved ₹{ord.savedAmount}</div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
