import React, { useState } from 'react';
import { Clock, Star, Flame, Info, ShoppingBag, Users, Sparkles, Scale } from 'lucide-react';

function DietDot({ diet }) {
  const color = diet === 'veg' ? 'border-emerald-600 text-emerald-600' : diet === 'egg' ? 'border-amber-500 text-amber-500' : 'border-red-600 text-red-600';
  const dot = diet === 'veg' ? 'bg-emerald-600' : diet === 'egg' ? 'bg-amber-500' : 'bg-red-600';
  return (
    <span className={`inline-flex items-center justify-center w-3.5 h-3.5 border-[1.5px] rounded-[3px] ${color}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${dot}`} />
    </span>
  );
}

export default function MealCard({ meal, onOrder, onAddToGroup, showAiBadge = false, ordering = false }) {
  const [showBreakdown, setShowBreakdown] = useState(false);
  const p = meal.pricing;

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 shadow-card hover:shadow-hover transition-all flex flex-col overflow-hidden group">
      {/* Top Visual Strip */}
      <div className="relative px-4 pt-4 pb-3 flex items-start justify-between bg-gradient-to-br from-orange-50/60 via-white to-slate-50">
        <div className="flex items-start gap-3">
          <div className="w-12 h-12 rounded-xl bg-white border border-slate-200/80 flex items-center justify-center text-2xl shadow-sm shrink-0">
            {meal.emoji || '🍱'}
          </div>
          <div>
            <div className="flex items-center gap-1.5 mb-0.5">
              <DietDot diet={meal.diet} />
              <span className="text-[11px] font-semibold text-slate-500 truncate max-w-[165px]">
                {meal.restaurant?.name || meal.restaurantName}
              </span>
            </div>
            <h3 className="font-bold text-[15px] text-ink leading-snug">{meal.name}</h3>
            <div className="flex items-center gap-2 mt-1 text-[11px] text-slate-500 font-medium">
              <span className="flex items-center gap-0.5 text-emerald-700 font-semibold">
                <Star className="w-3 h-3 fill-emerald-600 text-emerald-600" />
                {meal.rating}
              </span>
              <span>•</span>
              <span className="flex items-center gap-0.5">
                <Clock className="w-3 h-3" />
                {meal.restaurant?.etaMin || 20} min
              </span>
              {meal.restaurant?.openLate && (
                <>
                  <span>•</span>
                  <span className="text-purple-700 font-semibold">Late Night</span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Value / AI Score Badge */}
        <div className="flex flex-col items-end gap-1 shrink-0">
          {showAiBadge && meal.aiScore ? (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
              <Sparkles className="w-3 h-3" />
              {meal.aiScore}% match
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-swiggy-50 text-swiggy-700 border border-swiggy-200">
              <Flame className="w-3 h-3" />
              {p.valueScore}/100
            </span>
          )}
        </div>
      </div>

      {/* Body */}
      <div className="px-4 py-2.5 flex-1 flex flex-col gap-2.5">
        <p className="text-xs text-slate-500 line-clamp-2">{meal.description}</p>

        {/* AI Explainable Tags */}
        {showAiBadge && meal.aiReasons?.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {meal.aiReasons.map((reason, idx) => (
              <span
                key={idx}
                className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-indigo-50/70 text-indigo-700 border border-indigo-100"
              >
                {reason}
              </span>
            ))}
          </div>
        )}

        {/* Portion / Quantity Value Metrics */}
        <div className="grid grid-cols-3 gap-1.5 bg-slate-50 rounded-xl p-2 text-center border border-slate-100">
          <div>
            <div className="text-[10px] text-slate-500 font-medium flex items-center justify-center gap-0.5">
              <Scale className="w-2.5 h-2.5" /> Portion
            </div>
            <div className="text-xs font-bold text-ink">{p.portionGrams}g</div>
          </div>
          <div className="border-x border-slate-200/80">
            <div className="text-[10px] text-slate-500 font-medium">Energy / ₹</div>
            <div className="text-xs font-bold text-emerald-700">{p.kcalPerRupee} kcal</div>
          </div>
          <div>
            <div className="text-[10px] text-slate-500 font-medium">Protein</div>
            <div className="text-xs font-bold text-indigo-700">{p.proteinGrams}g</div>
          </div>
        </div>

        {/* TruePrice Breakdown Toggle */}
        {showBreakdown && (
          <div className="rounded-xl bg-amber-50/80 border border-amber-200/80 p-2.5 text-[11px] space-y-1 animate-slide-up">
            <div className="flex justify-between text-slate-700">
              <span>Menu Price</span>
              <span>₹{p.basePrice}</span>
            </div>
            <div className="flex justify-between text-emerald-700 font-semibold">
              <span>Student Coupon ({p.couponCode || 'NONE'})</span>
              <span>−₹{p.couponDiscount}</span>
            </div>
            <div className="flex justify-between text-slate-700">
              <span>Delivery Fee</span>
              <span>{p.deliveryFee === 0 ? 'FREE' : `₹${p.deliveryFee}`}</span>
            </div>
            <div className="flex justify-between text-slate-700">
              <span>Packaging + Platform + GST</span>
              <span>₹{p.packagingFee + p.platformFee + p.gst}</span>
            </div>
            <div className="flex justify-between font-bold text-ink border-t border-amber-200 pt-1">
              <span>TruePrice™ Payable</span>
              <span>₹{p.totalPrice}</span>
            </div>
          </div>
        )}
      </div>

      {/* Footer Price + Actions */}
      <div className="px-4 py-3 border-t border-slate-100 bg-slate-50/50 flex items-center justify-between gap-2">
        <div>
          <div className="flex items-baseline gap-1.5">
            <span className="text-lg font-extrabold text-ink">₹{p.totalPrice}</span>
            {p.savings > 0 && (
              <span className="text-[11px] text-slate-400 line-through">₹{p.mrpTotal}</span>
            )}
          </div>
          <button
            onClick={() => setShowBreakdown((v) => !v)}
            className="flex items-center gap-1 text-[10px] font-semibold text-emerald-700 hover:underline"
          >
            <Info className="w-3 h-3" />
            All-incl. TruePrice {showBreakdown ? '▲' : '▼'}
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          {onAddToGroup && (
            <button
              onClick={() => onAddToGroup(meal)}
              className="p-2 rounded-xl border border-slate-200 bg-white text-slate-700 hover:border-swiggy-500 hover:text-swiggy-600 transition"
              title="Pool in Hostel Group Order"
            >
              <Users className="w-4 h-4" />
            </button>
          )}
          <button
            onClick={() => onOrder(meal)}
            disabled={ordering}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-swiggy-500 hover:bg-swiggy-600 text-white text-xs font-bold shadow-sm transition active:scale-95 disabled:opacity-60"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>{ordering ? '...' : 'Order'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
