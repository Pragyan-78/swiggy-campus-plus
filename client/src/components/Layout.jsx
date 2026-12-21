import React from 'react';
import {
  Sparkles,
  Users,
  CalendarCheck,
  ReceiptText,
  Cpu,
  Terminal,
  ShieldCheck,
  LogIn,
  LogOut,
  MapPin,
  ChevronDown,
  ShoppingBag,
  Utensils,
  ArrowRight,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useMcp } from '../context/McpContext.jsx';
import { useCart } from '../context/CartContext.jsx';
import { NIT_SILCHAR_HOSTELS, CAMPUS_INFO } from '../lib/hostels.js';

const NAV_ITEMS = [
  { id: 'discover', label: 'Food', short: 'Food', icon: Sparkles },
  { id: 'group', label: 'SquadCart', short: 'Squad', icon: Users },
  { id: 'pass', label: 'MessPass', short: 'Pass', icon: CalendarCheck },
  { id: 'dineout', label: 'Dineout', short: 'Dineout', icon: Utensils },
  { id: 'orders', label: 'Savings', short: 'Orders', icon: ReceiptText },
  { id: 'arch', label: 'Impact', short: 'Impact', icon: Cpu },
];

export default function Layout({ activeTab, setActiveTab, onOpenAiChat, toast, children }) {
  const { user, setAuthModalOpen, logout, selectedHostel, setSelectedHostel } = useAuth();
  const { status, logs, setDrawerOpen } = useMcp();
  const { totalItems, subtotal, setCartOpen } = useCart();

  return (
    <div className="min-h-screen flex flex-col bg-canvas pb-28 md:pb-14">
      {/* Authentic Swiggy Sticky Header */}
      <header className="sticky top-0 z-40 bg-white/98 backdrop-blur border-b border-slate-200/80 shadow-[0_2px_10px_rgba(2,6,12,0.04)]">
        <div className="max-w-7xl mx-auto px-4 h-[72px] flex items-center justify-between gap-3">
          {/* Brand + Location Selector */}
          <div className="flex items-center gap-4 shrink-0">
            <button onClick={() => setActiveTab('discover')} className="flex items-center gap-2 group">
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-swiggy-500 to-orange-600 text-white flex items-center justify-center font-black text-xl shadow-md group-hover:scale-105 transition">
                S
              </div>
              <div className="leading-tight text-left hidden sm:block">
                <div className="flex items-center gap-1.5">
                  <span className="font-extrabold text-[17px] tracking-tight text-ink">swiggy</span>
                  <span className="text-[10px] font-extrabold uppercase tracking-wider px-1.5 py-0.5 rounded-md bg-swiggy-50 text-swiggy-600 border border-swiggy-200">
                    Campus
                  </span>
                </div>
              </div>
            </button>

            <div className="hidden lg:flex items-center gap-1.5 pl-3 border-l border-slate-200 text-left">
              <MapPin className="w-4 h-4 text-swiggy-500 shrink-0" />
              <div className="leading-tight">
                <div className="relative flex items-center">
                  <select
                    aria-label="Select NIT Silchar Hostel"
                    value={selectedHostel}
                    onChange={(e) => setSelectedHostel(e.target.value)}
                    className="appearance-none bg-transparent pr-5 text-xs font-extrabold text-ink cursor-pointer focus:outline-none max-w-[190px] truncate"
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
                  <ChevronDown className="w-3.5 h-3.5 text-swiggy-500 pointer-events-none absolute right-0" />
                </div>
                <div className="text-[11px] text-slate-500 truncate max-w-[190px]">
                  {CAMPUS_INFO.subtitle}
                </div>
              </div>
            </div>
          </div>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-1">
            {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  onClick={() => setActiveTab(id)}
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-[13px] font-bold transition-all ${
                    active
                      ? 'text-swiggy-600 bg-swiggy-50'
                      : 'text-slateInk hover:text-swiggy-600 hover:bg-slate-50'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {label}
                </button>
              );
            })}
          </nav>

          {/* Right Controls */}
          <div className="flex items-center gap-2 shrink-0">
            {/* MCP Inspector Pill */}
            <button
              onClick={() => setDrawerOpen(true)}
              className="hidden xl:flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-[11px] font-bold border border-emerald-200 bg-brandGreen-soft text-brandGreen-dark hover:bg-emerald-100 transition"
              title="Inspect live Swiggy MCP JSON-RPC calls"
            >
              <span className="w-2 h-2 rounded-full bg-brandGreen animate-pulse" />
              <Terminal className="w-3.5 h-3.5" />
              <span>MCP {status?.mode === 'live' ? 'Live' : 'ON'}</span>
              <span className="bg-brandGreen text-white px-1.5 py-0.5 rounded-full text-[10px]">
                {logs.length}
              </span>
            </button>

            {/* Cart Button */}
            <button
              onClick={() => setCartOpen(true)}
              className="relative flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 hover:border-swiggy-400 bg-white text-ink text-xs font-extrabold transition"
            >
              <ShoppingBag className="w-4 h-4 text-swiggy-500" />
              <span className="hidden sm:inline">Cart</span>
              {totalItems > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-brandGreen text-white text-[10px] font-extrabold">
                  {totalItems}
                </span>
              )}
            </button>

            {/* User / Auth */}
            {user ? (
              <div className="flex items-center gap-1">
                <button
                  onClick={() => setAuthModalOpen(true)}
                  className="flex items-center gap-2 pl-1 pr-2.5 py-1 rounded-full bg-slate-100 hover:bg-slate-200/80 transition"
                >
                  {user.avatar?.startsWith('http') ? (
                    <img src={user.avatar} alt={user.name} className="w-7 h-7 rounded-full object-cover" />
                  ) : (
                    <span className="w-7 h-7 rounded-full bg-ink text-white text-xs font-extrabold flex items-center justify-center">
                      {user.avatar || user.name.slice(0, 2).toUpperCase()}
                    </span>
                  )}
                  <span className="hidden xl:inline text-xs font-bold text-ink max-w-[80px] truncate">
                    {user.name.split(' ')[0]}
                  </span>
                  {user.swiggyLinked && <ShieldCheck className="w-3.5 h-3.5 text-brandGreen" />}
                </button>
                <button
                  onClick={logout}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition"
                  title="Sign out"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <button
                onClick={() => setAuthModalOpen(true)}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-ink text-white text-xs font-bold hover:bg-slate-800 transition"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Sign In</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-6">{children}</main>

      {/* Signature Swiggy Floating Bottom Cart Bar */}
      {totalItems > 0 && (
        <div className="fixed bottom-16 md:bottom-6 left-1/2 -translate-x-1/2 z-40 w-[92%] max-w-lg animate-slide-up">
          <button
            onClick={() => setCartOpen(true)}
            className="w-full px-5 py-3.5 rounded-2xl bg-brandGreen hover:bg-brandGreen-dark text-white shadow-float flex items-center justify-between transition active:scale-[0.99]"
          >
            <div className="text-left">
              <div className="text-xs font-extrabold tracking-wide">
                {totalItems} {totalItems === 1 ? 'ITEM' : 'ITEMS'} • ₹{subtotal}
              </div>
              <div className="text-[10px] text-emerald-100 font-semibold">
                Extra campus coupon savings at checkout
              </div>
            </div>
            <div className="flex items-center gap-1.5 font-extrabold text-xs tracking-wide">
              VIEW CART
              <ArrowRight className="w-4 h-4" />
            </div>
          </button>
        </div>
      )}

      {/* Floating AI Assistant Pill */}
      <button
        onClick={onOpenAiChat}
        className={`fixed right-5 z-40 flex items-center gap-2 px-4 py-3 rounded-full bg-gradient-to-r from-swiggy-500 to-orange-600 text-white font-extrabold text-xs shadow-float hover:scale-105 active:scale-95 transition-all animate-pulse-soft ${
          totalItems > 0 ? 'bottom-36 md:bottom-24' : 'bottom-20 md:bottom-6'
        }`}
      >
        <Sparkles className="w-4 h-4" />
        <span>Ask Campus AI</span>
      </button>

      {/* Toast */}
      {toast && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 animate-slide-up">
          <div
            className={`px-4 py-2.5 rounded-2xl shadow-float text-xs font-bold text-white flex items-center gap-2 ${
              toast.type === 'error' ? 'bg-red-600' : 'bg-ink'
            }`}
          >
            <span>{toast.message}</span>
          </div>
        </div>
      )}

      {/* Mobile Bottom Nav */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-slate-200 px-1 py-1.5 flex items-center justify-around">
        {NAV_ITEMS.map(({ id, short, icon: Icon }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              onClick={() => setActiveTab(id)}
              className={`flex flex-col items-center gap-0.5 px-2 py-1 rounded-lg text-[10px] font-bold ${
                active ? 'text-swiggy-600' : 'text-slate-500'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{short}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
