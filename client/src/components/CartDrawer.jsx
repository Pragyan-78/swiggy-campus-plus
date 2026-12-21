import React, { useState, useEffect } from 'react';
import { X, ShoppingBag, Tag, Users, ShieldCheck, ArrowRight, Trash2, Sparkles } from 'lucide-react';
import { useCart } from '../context/CartContext.jsx';
import { useMcp } from '../context/McpContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { getDropPointForHostel } from '../lib/hostels.js';
import { apiRequest } from '../lib/api.js';

const COUPONS = [
  { code: 'CAMPUS20', label: '20% off up to ₹40 (Student ID)' },
  { code: 'FIRST50', label: '25% off up to ₹50 (Campus Welcome)' },
  { code: 'STUDENT15', label: '12% off up to ₹25 (All Orders)' },
];

export default function CartDrawer({ onToast, onConvertToGroup }) {
  const { items, cartOpen, setCartOpen, addItem, decrement, removeItem, clearCart, subtotal, setTracking } = useCart();
  const { refreshMcp } = useMcp();
  const { selectedHostel } = useAuth();
  const [coupon, setCoupon] = useState('CAMPUS20');
  const [dropNote, setDropNote] = useState(`Leave at ${getDropPointForHostel(selectedHostel)}`);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setDropNote(`Leave at ${getDropPointForHostel(selectedHostel)}`);
  }, [selectedHostel]);

  if (!cartOpen) return null;

  const deliveryFee = subtotal >= 199 ? 0 : 18;
  const packagingFee = 6;
  const platformFee = 4;
  const couponDiscount =
    coupon === 'CAMPUS20'
      ? Math.min(40, Math.round(subtotal * 0.2))
      : coupon === 'FIRST50'
      ? Math.min(50, Math.round(subtotal * 0.25))
      : Math.min(25, Math.round(subtotal * 0.12));
  const gst = Math.round(Math.max(0, subtotal - couponDiscount) * 0.05);
  const grandTotal = Math.max(1, subtotal - couponDiscount + deliveryFee + packagingFee + platformFee + gst);

  const handleCheckout = async () => {
    if (items.length === 0) return;
    setBusy(true);
    try {
      const res = await apiRequest('/api/orders/checkout', {
        method: 'POST',
        body: JSON.stringify({
          items: items.map((i) => ({ itemSku: i.sku, quantity: i.quantity })),
          couponCode: coupon,
          dropNote,
        }),
      });
      await refreshMcp();
      clearCart();
      setCartOpen(false);
      setTracking({
        ...res.tracking,
        bill: res.bill,
        items: res.items,
      });
      onToast(`Order placed! Live tracking active for ${res.tracking.dropPoint}.`);
    } catch (err) {
      onToast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-ink/50 backdrop-blur-xs flex justify-end">
      <div className="bg-canvas w-full max-w-md h-full flex flex-col shadow-2xl animate-slide-up">
        {/* Header */}
        <div className="bg-white px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-swiggy-500 text-white flex items-center justify-center">
              <ShoppingBag className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-extrabold text-sm text-ink">Your Campus Cart</h3>
              <p className="text-[11px] text-slate-500">TruePrice™ transparent checkout</p>
            </div>
          </div>
          <button
            onClick={() => setCartOpen(false)}
            className="p-2 rounded-xl hover:bg-slate-100 text-slate-500 hover:text-ink"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {items.length === 0 ? (
            <div className="bg-white rounded-3xl border border-slate-200 p-10 text-center space-y-2 mt-6">
              <img src="/images/biryani.jpg" alt="Empty cart" className="w-24 h-24 rounded-full object-cover mx-auto opacity-85 shadow-sm" />
              <h4 className="font-extrabold text-base text-ink pt-2">Your cart is empty</h4>
              <p className="text-xs text-slate-500">Add delicious TruePrice™ student meals to start saving.</p>
            </div>
          ) : (
            <>
              {/* SquadCart Smart Nudge */}
              <div className="rounded-2xl bg-gradient-to-r from-indigo-600 to-purple-600 text-white p-3.5 flex items-center justify-between gap-3 shadow-sm">
                <div className="flex items-center gap-2.5">
                  <Users className="w-5 h-5 text-amber-300 shrink-0" />
                  <div className="text-[11px] leading-snug">
                    <div className="font-extrabold">Save ₹{Math.max(18, deliveryFee + 12)} extra with roommates!</div>
                    <div className="text-indigo-100">Pool this cart into a Hostel SquadCart QR.</div>
                  </div>
                </div>
                <button
                  onClick={() => {
                    onConvertToGroup?.(items[0]);
                    setCartOpen(false);
                  }}
                  className="shrink-0 px-2.5 py-1.5 rounded-lg bg-white text-indigo-700 text-[11px] font-extrabold hover:bg-indigo-50"
                >
                  Pool
                </button>
              </div>

              {/* Cart Items */}
              <div className="bg-white rounded-2xl border border-slate-200/80 divide-y divide-slate-100 shadow-card">
                {items.map((item) => (
                  <div key={item.sku} className="p-3.5 flex items-center gap-3">
                    <img
                      src={item.imageUrl}
                      alt={item.name}
                      className="w-14 h-14 rounded-xl object-cover shrink-0 border border-slate-200"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`inline-flex items-center justify-center w-3.5 h-3.5 border-[1.5px] rounded-[3px] shrink-0 ${
                            item.diet === 'veg' ? 'border-brandGreen' : item.diet === 'egg' ? 'border-amber-500' : 'border-red-600'
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              item.diet === 'veg' ? 'bg-brandGreen' : item.diet === 'egg' ? 'bg-amber-500' : 'bg-red-600'
                            }`}
                          />
                        </span>
                        <div className="font-bold text-xs text-ink truncate">{item.name}</div>
                      </div>
                      <div className="text-[11px] text-slate-500 truncate">{item.restaurantName}</div>
                      <div className="text-xs font-extrabold text-ink mt-0.5">₹{item.basePrice * item.quantity}</div>
                    </div>

                    <div className="flex flex-col items-end gap-1.5 shrink-0">
                      <div className="flex items-center border border-slate-300 rounded-lg bg-white overflow-hidden">
                        <button
                          onClick={() => decrement(item.sku)}
                          className="px-2 py-1 text-brandGreen font-extrabold text-xs hover:bg-brandGreen-soft"
                        >
                          −
                        </button>
                        <span className="px-2 text-xs font-extrabold text-brandGreen">{item.quantity}</span>
                        <button
                          onClick={() => addItem(item)}
                          className="px-2 py-1 text-brandGreen font-extrabold text-xs hover:bg-brandGreen-soft"
                        >
                          +
                        </button>
                      </div>
                      <button
                        onClick={() => removeItem(item.sku)}
                        className="text-[10px] text-slate-400 hover:text-red-500 flex items-center gap-0.5"
                      >
                        <Trash2 className="w-2.5 h-2.5" /> Remove
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Coupon Selector */}
              <div className="bg-white rounded-2xl border border-slate-200/80 p-3.5 space-y-2 shadow-card">
                <div className="font-extrabold text-xs text-ink flex items-center gap-1.5">
                  <Tag className="w-3.5 h-3.5 text-swiggy-500" /> Apply Campus Coupon
                </div>
                <div className="space-y-1.5">
                  {COUPONS.map((c) => {
                    const active = coupon === c.code;
                    return (
                      <button
                        key={c.code}
                        onClick={() => setCoupon(c.code)}
                        className={`w-full text-left px-3 py-2 rounded-xl border text-xs flex items-center justify-between transition ${
                          active
                            ? 'border-brandGreen bg-brandGreen-soft text-brandGreen-dark font-bold'
                            : 'border-slate-200 hover:border-swiggy-300 text-slateInk'
                        }`}
                      >
                        <span>
                          <strong className="font-mono">{c.code}</strong> — {c.label}
                        </span>
                        {active && <Sparkles className="w-3.5 h-3.5" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Hostel Drop Note */}
              <div className="bg-white rounded-2xl border border-slate-200/80 p-3.5 space-y-1.5 shadow-card">
                <label className="text-xs font-extrabold text-ink block">Hostel Drop Instruction</label>
                <input
                  value={dropNote}
                  onChange={(e) => setDropNote(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-100 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-swiggy-500"
                  placeholder="e.g. Call at Block C gate"
                />
              </div>

              {/* Bill Details */}
              <div className="bg-white rounded-2xl border border-slate-200/80 p-4 space-y-1.5 text-xs shadow-card">
                <div className="font-extrabold text-sm text-ink mb-1">Bill Details</div>
                <div className="flex justify-between text-slateInk">
                  <span>Item Total</span>
                  <span>₹{subtotal}</span>
                </div>
                <div className="flex justify-between text-brandGreen font-bold">
                  <span>Coupon ({coupon})</span>
                  <span>−₹{couponDiscount}</span>
                </div>
                <div className="flex justify-between text-slateInk">
                  <span>Delivery Fee</span>
                  <span className={deliveryFee === 0 ? 'text-brandGreen font-bold' : ''}>
                    {deliveryFee === 0 ? 'FREE' : `₹${deliveryFee}`}
                  </span>
                </div>
                <div className="flex justify-between text-slateInk">
                  <span>Packaging + Platform Fee</span>
                  <span>₹{packagingFee + platformFee}</span>
                </div>
                <div className="flex justify-between text-slateInk">
                  <span>GST & Charges (5%)</span>
                  <span>₹{gst}</span>
                </div>
                <div className="flex justify-between text-sm font-extrabold text-ink border-t border-slate-200 pt-2 mt-2">
                  <span>TO PAY</span>
                  <span>₹{grandTotal}</span>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Sticky Checkout Footer */}
        {items.length > 0 && (
          <div className="p-4 bg-white border-t border-slate-200 space-y-2">
            <div className="flex items-center justify-center gap-1.5 text-[11px] font-semibold text-brandGreen">
              <ShieldCheck className="w-3.5 h-3.5" />
              You saved ₹{couponDiscount + (deliveryFee === 0 ? 18 : 0)} with TruePrice™ campus pricing!
            </div>
            <button
              onClick={handleCheckout}
              disabled={busy}
              className="w-full py-3.5 px-5 rounded-2xl bg-brandGreen hover:bg-brandGreen-dark text-white font-extrabold text-sm flex items-center justify-between shadow-md transition active:scale-[0.99] disabled:opacity-60"
            >
              <span>{busy ? 'Placing Order via MCP...' : `PLACE ORDER • ₹${grandTotal}`}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
