import React, { useEffect, useState } from 'react';
import { X, CheckCircle2, Bike, MapPin, Phone, Star, ChefHat, ShieldCheck } from 'lucide-react';
import { useCart } from '../context/CartContext.jsx';

const STAGES = [
  { label: 'Confirmed', icon: CheckCircle2, desc: 'Sent to kitchen via Swiggy MCP' },
  { label: 'Preparing', icon: ChefHat, desc: 'Freshly packed with student seal' },
  { label: 'On the way', icon: Bike, desc: 'EV campus rider headed to your block' },
  { label: 'Arrived', icon: MapPin, desc: 'Meet rider at hostel gate drop point' },
];

export default function OrderTrackerModal() {
  const { tracking, setTracking } = useCart();
  const [stageIdx, setStageIdx] = useState(0);
  const [eta, setEta] = useState(22);

  useEffect(() => {
    if (!tracking) return;
    setStageIdx(0);
    setEta(tracking.etaMin || 22);
    const t1 = setTimeout(() => { setStageIdx(1); setEta(16); }, 2500);
    const t2 = setTimeout(() => { setStageIdx(2); setEta(7); }, 6500);
    const t3 = setTimeout(() => { setStageIdx(3); setEta(0); }, 11500);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, [tracking]);

  if (!tracking) return null;

  return (
    <div className="fixed inset-0 z-50 bg-ink/55 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-md w-full shadow-2xl overflow-hidden animate-slide-up">
        {/* Top Green/Orange Banner */}
        <div className={`px-6 py-5 text-white flex items-start justify-between ${stageIdx === 3 ? 'bg-brandGreen' : 'bg-gradient-to-r from-ink to-slate-800'}`}>
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-white/80">
              Live Hostel Delivery Tracker
            </div>
            <h2 className="text-2xl font-extrabold mt-0.5">
              {stageIdx === 3 ? 'Order Arrived!' : `Arriving in ${eta} mins`}
            </h2>
            <p className="text-xs text-white/85 mt-0.5">{STAGES[stageIdx].desc}</p>
          </div>
          <button
            onClick={() => setTracking(null)}
            className="p-1.5 rounded-full bg-white/15 hover:bg-white/25"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* Progress Steps */}
          <div className="relative flex items-center justify-between">
            <div className="absolute left-0 right-0 top-4 h-1 bg-slate-200 rounded-full -z-0">
              <div
                className="h-full bg-brandGreen rounded-full transition-all duration-700"
                style={{ width: `${(stageIdx / (STAGES.length - 1)) * 100}%` }}
              />
            </div>
            {STAGES.map((st, idx) => {
              const Icon = st.icon;
              const active = idx <= stageIdx;
              return (
                <div key={st.label} className="relative z-10 flex flex-col items-center gap-1.5">
                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center border-2 transition-all ${
                      active
                        ? 'bg-brandGreen border-brandGreen text-white shadow'
                        : 'bg-white border-slate-300 text-slate-400'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <span className={`text-[10px] font-bold ${active ? 'text-ink' : 'text-slate-400'}`}>
                    {st.label}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Rider Info */}
          <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-full bg-swiggy-500 text-white font-extrabold flex items-center justify-center text-sm shadow-sm">
                <Bike className="w-5 h-5" />
              </div>
              <div>
                <div className="font-bold text-sm text-ink">{tracking.riderName || 'Rahul Kumar'}</div>
                <div className="text-[11px] text-slate-500 flex items-center gap-1">
                  <Star className="w-3 h-3 fill-brandGreen text-brandGreen" />
                  {tracking.riderRating || 4.9} • {tracking.vehicle || 'EV Campus Bike'}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <div className="text-center px-2.5 py-1 rounded-lg bg-swiggy-50 border border-swiggy-200">
                <div className="text-[9px] font-bold uppercase text-swiggy-700">OTP</div>
                <div className="font-mono text-sm font-black text-swiggy-600">{tracking.otp}</div>
              </div>
              <button className="p-2.5 rounded-full bg-white border border-slate-200 text-brandGreen shadow-xs">
                <Phone className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Drop Location & Bill */}
          <div className="space-y-2 text-xs">
            <div className="flex items-center gap-2 text-slateInk">
              <MapPin className="w-4 h-4 text-swiggy-500 shrink-0" />
              <span>
                Drop Point: <strong className="text-ink">{tracking.dropPoint}</strong>
              </span>
            </div>
            <div className="flex items-center justify-between pt-2 border-t border-slate-100">
              <span className="flex items-center gap-1 text-brandGreen font-semibold">
                <ShieldCheck className="w-4 h-4" /> Paid via TruePrice™
              </span>
              <span className="font-extrabold text-sm text-ink">₹{tracking.bill?.grandTotal}</span>
            </div>
          </div>

          <button
            onClick={() => setTracking(null)}
            className="w-full py-2.5 rounded-xl bg-ink text-white text-xs font-bold hover:bg-slate-800 transition"
          >
            Back to Swiggy Campus
          </button>
        </div>
      </div>
    </div>
  );
}
