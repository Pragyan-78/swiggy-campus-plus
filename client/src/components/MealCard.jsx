import React, { useState } from 'react';
import { Clock, Star, Heart, Info, Users, Sparkles, Flame, Scale } from 'lucide-react';
import { useCart } from '../context/CartContext.jsx';

function DietMark({ diet }) {
  const isVeg = diet === 'veg';
  const isEgg = diet === 'egg';
  const border = isVeg ? 'border-brandGreen' : isEgg ? 'border-amber-500' : 'border-red-600';
  const dot = isVeg ? 'bg-brandGreen' : isEgg ? 'bg-amber-500' : 'bg-red-600';
  return (
    <span className={`inline-flex items-center justify-center w-3.5 h-3.5 border-[1.5px] rounded-[3px] bg-white shrink-0 ${border}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${dot}`} />
    </span>
  );
}

export default function MealCard({ meal, onAddToGroup, showAiBadge = false, onToast }) {
  const { addItem, decrement, getQty, favorites, toggleFavorite } = useCart();
  const [showBreakdown, setShowBreakdown] = useState(false);

  const qty = getQty(meal.sku);
  const fav = favorites.includes(meal.sku);
  const p = meal.pricing;
  const discountPct = meal.mrp > meal.basePrice ? Math.round(((meal.mrp - meal.basePrice) / meal.mrp) * 100) : 0;

  return (
    <div className="bg-white rounded-[22px] border border-slate-200/80 shadow-card hover:shadow-hover hover:-translate-y-0.5 transition-all duration-200 flex flex-col overflow-hidden group">
      {/* Full-bleed Swiggy Food Photo */}
      <div className="relative h-44 w-full overflow-hidden bg-slate-200">
        <img
          src={meal.imageUrl || '/images/rajma-chawal.jpg'}
          alt={meal.name}
          loading="lazy"
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
        />
        {/* Signature Swiggy Dark Gradient Scrim */}
        <div className="absolute inset-0 swiggy-scrim pointer-events-none" />

        {/* Top Badges */}
        <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            {showAiBadge && meal.aiScore ? (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-extrabold bg-white/95 text-indigo-700 shadow-sm backdrop-blur">
                <Sparkles className="w-3 h-3" />
                {meal.aiScore}% AI MATCH
              </span>
            ) : p.valueScore >= 75 ? (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-extrabold bg-swiggy-500 text-white shadow-sm">
                <Flame className="w-3 h-3" />
                BEST VALUE {p.valueScore}
              </span>
            ) : null}
          </div>

          <button
            onClick={() => toggleFavorite(meal.sku)}
            className="w-8 h-8 rounded-full bg-white/90 hover:bg-white flex items-center justify-center shadow-sm transition active:scale-90"
            title={fav ? 'Remove from favorites' : 'Save meal'}
          >
            <Heart className={`w-4 h-4 ${fav ? 'fill-red-500 text-red-500' : 'text-slate-600'}`} />
          </button>
        </div>

        {/* Bottom-Left Swiggy Offer Overlay */}
        <div className="absolute bottom-2.5 left-3 right-3 flex items-end justify-between text-white">
          <div>
            <div className="font-extrabold text-[17px] tracking-tight leading-none drop-shadow">
              ₹{p.totalPrice} TRUEPRICE
            </div>
            <div className="text-[10px] font-bold text-emerald-300 mt-0.5 tracking-wide">
              {discountPct > 0 ? `${discountPct}% OFF • ` : ''}
              {meal.restaurant?.openLate ? 'OPEN LATE' : 'DELIVERY INCLUDED'}
            </div>
          </div>

          {onAddToGroup && (
            <button
              onClick={() => onAddToGroup(meal)}
              className="px-2 py-1 rounded-lg bg-white/20 hover:bg-white/30 backdrop-blur text-[10px] font-bold flex items-center gap-1 border border-white/30 transition"
              title="Pool in Hostel SquadCart"
            >
              <Users className="w-3 h-3" /> Pool
            </button>
          )}
        </div>
      </div>

      {/* Content */}
      <div className="p-4 flex-1 flex flex-col gap-2.5">
        <div>
          <div className="flex items-center justify-between gap-2 mb-1">
            <div className="flex items-center gap-1.5 min-w-0">
              <DietMark diet={meal.diet} />
              <span className="text-[11px] font-semibold text-slate-500 truncate">
                {meal.restaurant?.name || meal.restaurantName}
              </span>
            </div>
            {/* Authentic Swiggy Green Rating Pill */}
            <div className="flex items-center gap-1 text-[11px] font-extrabold text-ink shrink-0">
              <span className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-brandGreen text-white">
                <Star className="w-2.5 h-2.5 fill-white" />
              </span>
              {meal.rating}
              <span className="text-slate-400 font-semibold">•</span>
              <span className="text-slateInk font-bold flex items-center gap-0.5">
                <Clock className="w-3 h-3 text-slate-400" />
                {meal.restaurant?.etaMin || 20}m
              </span>
            </div>
          </div>

          <h3 className="font-extrabold text-[15px] text-ink leading-snug line-clamp-1">
            {meal.name}
          </h3>
          <p className="text-[11.5px] text-slate-500 line-clamp-2 mt-0.5 leading-relaxed">
            {meal.description}
          </p>
        </div>

        {/* AI Explainable Tags */}
        {showAiBadge && meal.aiReasons?.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {meal.aiReasons.map((reason, idx) => (
              <span
                key={idx}
                className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-100"
              >
                {reason}
              </span>
            ))}
          </div>
        )}

        {/* Portion & Nutrition Value Strip */}
        <div className="flex items-center justify-between text-[11px] font-semibold text-slateInk bg-slate-50 px-3 py-1.5 rounded-xl border border-slate-100">
          <span className="flex items-center gap-1">
            <Scale className="w-3 h-3 text-swiggy-500" />
            {p.portionGrams}g
          </span>
          <span className="text-brandGreen font-bold">{p.kcalPerRupee} kcal/₹</span>
          <span className="text-indigo-700 font-bold">{p.proteinGrams}g protein</span>
        </div>

        {/* Expandable TruePrice Breakdown */}
        {showBreakdown && (
          <div className="rounded-xl bg-swiggy-50/70 border border-swiggy-200 p-2.5 text-[11px] space-y-1 animate-slide-up">
            <div className="flex justify-between text-slateInk">
              <span>Menu Price</span>
              <span>₹{p.basePrice}</span>
            </div>
            <div className="flex justify-between text-brandGreen font-bold">
              <span>Coupon ({p.couponCode || 'NONE'})</span>
              <span>−₹{p.couponDiscount}</span>
            </div>
            <div className="flex justify-between text-slateInk">
              <span>Delivery Fee</span>
              <span>{p.deliveryFee === 0 ? 'FREE' : `₹${p.deliveryFee}`}</span>
            </div>
            <div className="flex justify-between text-slateInk">
              <span>Packaging + Platform + GST</span>
              <span>₹{p.packagingFee + p.platformFee + p.gst}</span>
            </div>
            <div className="flex justify-between font-extrabold text-ink border-t border-swiggy-200 pt-1">
              <span>Final TruePrice™</span>
              <span>₹{p.totalPrice}</span>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Action Bar: TruePrice + Authentic Swiggy ADD Stepper */}
      <div className="px-4 py-3 border-t border-slate-100 flex items-center justify-between gap-2 bg-white">
        <div>
          <div className="flex items-baseline gap-1.5">
            <span className="text-base font-extrabold text-ink">₹{p.totalPrice}</span>
            {p.savings > 0 && (
              <span className="text-[11px] text-slate-400 line-through font-medium">₹{p.mrpTotal}</span>
            )}
          </div>
          <button
            onClick={() => setShowBreakdown((v) => !v)}
            className="flex items-center gap-0.5 text-[10px] font-bold text-brandGreen hover:underline"
          >
            <Info className="w-3 h-3" />
            All-incl. breakdown {showBreakdown ? '▲' : '▼'}
          </button>
        </div>

        {qty === 0 ? (
          <button
            onClick={() => {
              addItem(meal);
              onToast?.(`Added ${meal.name} to cart!`);
            }}
            className="px-6 py-2 rounded-xl bg-white border border-slate-300 text-brandGreen font-extrabold text-xs tracking-wide shadow-sm hover:bg-brandGreen hover:text-white hover:border-brandGreen transition-all active:scale-95"
          >
            ADD
          </button>
        ) : (
          <div className="flex items-center rounded-xl bg-brandGreen text-white shadow-sm overflow-hidden">
            <button
              onClick={() => decrement(meal.sku)}
              className="px-3 py-2 font-extrabold text-xs hover:bg-brandGreen-dark transition"
            >
              −
            </button>
            <span className="px-2.5 text-xs font-extrabold">{qty}</span>
            <button
              onClick={() => addItem(meal)}
              className="px-3 py-2 font-extrabold text-xs hover:bg-brandGreen-dark transition"
            >
              +
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
