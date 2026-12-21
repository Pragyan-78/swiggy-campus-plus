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
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useMcp } from '../context/McpContext.jsx';

const NAV_ITEMS = [
  { id: 'discover', label: 'Budget & AI', short: 'Discover', icon: Sparkles },
  { id: 'group', label: 'SquadCart', short: 'Group', icon: Users },
  { id: 'pass', label: 'MessPass', short: 'Pass', icon: CalendarCheck },
  { id: 'orders', label: 'My Savings', short: 'Orders', icon: ReceiptText },
  { id: 'arch', label: 'System & Impact', short: 'Impact', icon: Cpu },
];

export default function Layout({ activeTab, setActiveTab, onOpenAiChat, toast, children }) {
  const { user, setAuthModalOpen, logout } = useAuth();
  const { status, logs, setDrawerOpen } = useMcp();

  return (
    <div className="min-h-screen flex flex-col bg-canvas pb-20 md:pb-10">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between gap-3">
          {/* Brand */}
          <button
            onClick={() => setActiveTab('discover')}
            className="flex items-center gap-2.5 text-left shrink-0"
          >
            <div className="w-9 h-9 rounded-xl bg-swiggy-500 text-white flex items-center justify-center font-extrabold text-lg shadow-sm">
              S
            </div>
            <div className="leading-tight">
              <div className="flex items-center gap-1.5">
                <span className="font-extrabold text-[15px] tracking-tight text-ink">Swiggy</span>
                <span className="text-[11px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-swiggy-50 text-swiggy-600 border border-swiggy-200">
                  Campus
                </span>
              </div>
              <div className="hidden sm:flex items-center gap-1 text-[11px] text-slate-500">
                <MapPin className="w-3 h-3 text-swiggy-500" />
                <span>{user?.hostel || 'Aravali Hostel, Block C'}</span>
              </div>
            </div>
          </button>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-1 bg-slate-100/90 p-1 rounded-xl">
            {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  onClick={() => setActiveTab(id)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-semibold transition-all ${
                    active
                      ? 'bg-white text-swiggy-600 shadow-sm'
                      : 'text-slate-600 hover:text-ink'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {label}
                </button>
              );
            })}
          </nav>

          {/* Actions */}
          <div className="flex items-center gap-2">
            {/* MCP Inspector Pill */}
            <button
              onClick={() => setDrawerOpen(true)}
              className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 transition"
              title="Inspect live Swiggy MCP JSON-RPC calls"
            >
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <Terminal className="w-3.5 h-3.5" />
              <span>MCP {status?.mode === 'live' ? 'Live' : 'Active'}</span>
              <span className="bg-emerald-600 text-white px-1.5 py-0.5 rounded-full text-[10px]">
                {logs.length}
              </span>
            </button>

            {/* Auth Button */}
            {user ? (
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => setAuthModalOpen(true)}
                  className="flex items-center gap-2 pl-1 pr-2.5 py-1 rounded-full bg-slate-100 hover:bg-slate-200/80 transition"
                >
                  {user.avatar?.startsWith('http') ? (
                    <img src={user.avatar} alt={user.name} className="w-7 h-7 rounded-full object-cover" />
                  ) : (
                    <span className="w-7 h-7 rounded-full bg-ink text-white text-xs font-bold flex items-center justify-center">
                      {user.avatar || user.name.slice(0, 2).toUpperCase()}
                    </span>
                  )}
                  <span className="hidden lg:inline text-xs font-semibold text-ink max-w-[90px] truncate">
                    {user.name.split(' ')[0]}
                  </span>
                  {user.swiggyLinked && <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />}
                </button>
                <button
                  onClick={logout}
                  className="p-1.5 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50 transition"
                  title="Sign out"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <button
                onClick={() => setAuthModalOpen(true)}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-ink text-white text-xs font-semibold hover:bg-slate-800 transition"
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

      {/* Floating AI Assistant Trigger */}
      <button
        onClick={onOpenAiChat}
        className="fixed bottom-20 md:bottom-6 right-5 z-40 flex items-center gap-2 px-4 py-3 rounded-full bg-gradient-to-r from-swiggy-500 to-orange-600 text-white font-bold text-sm shadow-lg hover:scale-105 active:scale-95 transition-transform"
      >
        <Sparkles className="w-4 h-4" />
        <span>Ask Campus AI</span>
      </button>

      {/* Toast Notification */}
      {toast && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 animate-slide-up">
          <div
            className={`px-4 py-2.5 rounded-xl shadow-lg text-sm font-semibold text-white flex items-center gap-2 ${
              toast.type === 'error' ? 'bg-red-600' : 'bg-ink'
            }`}
          >
            <span>{toast.message}</span>
          </div>
        </div>
      )}

      {/* Mobile Bottom Nav */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-slate-200 px-2 py-1.5 flex items-center justify-around">
        {NAV_ITEMS.map(({ id, short, icon: Icon }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              onClick={() => setActiveTab(id)}
              className={`flex flex-col items-center gap-0.5 px-2.5 py-1 rounded-lg text-[10px] font-semibold ${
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
