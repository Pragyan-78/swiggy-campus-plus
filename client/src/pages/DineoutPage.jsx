import React, { useEffect, useState } from 'react';
import { Utensils, Star, MapPin, Tag, Users, CheckCircle2, X, Calendar, Sparkles } from 'lucide-react';
import { apiRequest } from '../lib/api.js';
import { useMcp } from '../context/McpContext.jsx';

export default function DineoutPage({ onToast }) {
  const { refreshMcp } = useMcp();
  const [venues, setVenues] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [selectedVenue, setSelectedVenue] = useState(null);
  const [slot, setSlot] = useState('');
  const [guests, setGuests] = useState(4);
  const [busy, setBusy] = useState(false);

  const load = async () => {
    try {
      const res = await apiRequest('/api/dineout/venues');
      setVenues(res.venues || []);
      setBookings(res.bookings || []);
      refreshMcp();
    } catch {
      // silent
    }
  };

  useEffect(() => {
    load();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const handleBook = async (e) => {
    e.preventDefault();
    if (!selectedVenue || !slot) return;
    setBusy(true);
    try {
      const res = await apiRequest('/api/dineout/book', {
        method: 'POST',
        body: JSON.stringify({ venueId: selectedVenue.id, slot, guests }),
      });
      setBookings((prev) => [res.booking, ...prev]);
      setSelectedVenue(null);
      refreshMcp();
      onToast(`Table booked at ${res.booking.venueName} for ${guests} (${slot})! +DineCash unlocked.`);
    } catch (err) {
      onToast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="relative rounded-[28px] overflow-hidden bg-ink text-white shadow-lg min-h-[190px] flex items-center">
        <img src="/images/dineout-cafe.jpg" alt="Campus Dineout" className="absolute inset-0 w-full h-full object-cover opacity-50" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#02060C]/95 via-[#1C1C28]/75 to-purple-900/40" />
        <div className="relative z-10 p-6 md:p-8 max-w-xl space-y-2">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-purple-500/30 border border-purple-300/40 text-purple-100">
            <Sparkles className="w-3 h-3" /> Swiggy Dineout • MCP Connected
          </div>
          <h1 className="text-2xl md:text-3xl font-extrabold">Campus Squad Hangouts</h1>
          <p className="text-xs md:text-sm text-slate-200">
            Flash your Student ID at nearby cafés & dhabas for flat up to 25% off + bonus DineCash when booking tables for your hostel squad.
          </p>
        </div>
      </div>

      {/* Venues Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {venues.map((v) => (
          <div key={v.id} className="bg-white rounded-[24px] border border-slate-200/80 shadow-card hover:shadow-hover overflow-hidden transition flex flex-col">
            <div className="relative h-48 overflow-hidden">
              <img src={v.imageUrl} alt={v.name} className="w-full h-full object-cover hover:scale-105 transition duration-500" />
              <div className="absolute inset-0 swiggy-scrim" />
              <div className="absolute top-3 left-3 flex gap-1.5 flex-wrap">
                {v.tags.map((t) => (
                  <span key={t} className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-white/95 text-ink shadow-xs">
                    {t}
                  </span>
                ))}
              </div>
              <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between text-white">
                <div>
                  <h3 className="text-lg font-extrabold leading-tight drop-shadow">{v.name}</h3>
                  <div className="text-xs text-slate-200 flex items-center gap-1 mt-0.5">
                    <MapPin className="w-3 h-3" /> {v.area}
                  </div>
                </div>
                <span className="flex items-center gap-1 bg-brandGreen text-white text-xs font-extrabold px-2 py-0.5 rounded-lg">
                  <Star className="w-3 h-3 fill-white" /> {v.rating}
                </span>
              </div>
            </div>

            <div className="p-4 flex-1 flex flex-col justify-between gap-3">
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs text-slateInk">
                  <span className="font-semibold">{v.cuisine}</span>
                  <span className="font-extrabold text-ink">₹{v.costForTwo} for two</span>
                </div>
                <div className="p-2.5 rounded-xl bg-gradient-to-r from-brandGreen-soft to-emerald-50 border border-emerald-200 flex items-center justify-between text-xs font-bold text-brandGreen-dark">
                  <span className="flex items-center gap-1.5">
                    <Tag className="w-3.5 h-3.5" /> {v.studentDeal}
                  </span>
                  <span className="text-[10px] bg-brandGreen text-white px-2 py-0.5 rounded-full">
                    +₹{v.dineCashBonus} DineCash
                  </span>
                </div>
              </div>

              <button
                onClick={() => {
                  setSelectedVenue(v);
                  setSlot(v.slotOptions[0]);
                  setGuests(4);
                }}
                className="w-full py-2.5 rounded-xl bg-ink hover:bg-swiggy-500 text-white text-xs font-extrabold flex items-center justify-center gap-1.5 transition"
              >
                <Utensils className="w-3.5 h-3.5" /> Reserve Table & Unlock Deal
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Recent Bookings */}
      {bookings.length > 0 && (
        <section className="bg-white rounded-3xl border border-slate-200/80 shadow-card p-5 space-y-3">
          <h3 className="font-extrabold text-sm text-ink flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-brandGreen" /> Your Active Table Reservations
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {bookings.map((b) => (
              <div key={b.id} className="p-3.5 rounded-2xl bg-brandGreen-soft/70 border border-emerald-200 flex items-center justify-between text-xs">
                <div>
                  <div className="font-extrabold text-ink">{b.venueName}</div>
                  <div className="text-slateInk">
                    <Calendar className="w-3 h-3 inline mr-1" />
                    {b.slot} • {b.guests} students • Code <strong className="font-mono">{b.id}</strong>
                  </div>
                </div>
                <span className="font-extrabold text-brandGreen-dark">+₹{b.dineCashEarned} DC</span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Booking Modal */}
      {selectedVenue && (
        <div className="fixed inset-0 z-50 bg-ink/50 backdrop-blur-sm flex items-center justify-center p-4">
          <form onSubmit={handleBook} className="bg-white rounded-3xl max-w-md w-full shadow-2xl overflow-hidden animate-slide-up">
            <div className="relative h-32">
              <img src={selectedVenue.imageUrl} alt={selectedVenue.name} className="w-full h-full object-cover" />
              <div className="absolute inset-0 bg-ink/60 flex items-end justify-between p-4 text-white">
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">Swiggy Dineout MCP</div>
                  <h3 className="font-extrabold text-lg">{selectedVenue.name}</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedVenue(null)}
                  className="p-1.5 rounded-full bg-white/20 hover:bg-white/30"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="p-5 space-y-4">
              <div>
                <label className="text-xs font-extrabold text-ink block mb-1.5">Pick Time Slot</label>
                <div className="grid grid-cols-2 gap-2">
                  {selectedVenue.slotOptions.map((s) => (
                    <button
                      type="button"
                      key={s}
                      onClick={() => setSlot(s)}
                      className={`py-2 rounded-xl text-xs font-bold border transition ${
                        slot === s
                          ? 'bg-swiggy-500 text-white border-swiggy-500'
                          : 'bg-slate-50 text-ink border-slate-200 hover:border-swiggy-400'
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-xs font-extrabold text-ink flex items-center gap-1.5 mb-1.5">
                  <Users className="w-3.5 h-3.5 text-swiggy-500" /> Squad Size: {guests} students
                </label>
                <input
                  type="range"
                  min="2"
                  max="12"
                  value={guests}
                  onChange={(e) => setGuests(Number(e.target.value))}
                  className="w-full accent-[#FC8019]"
                />
              </div>

              <button
                disabled={busy}
                type="submit"
                className="w-full py-3 rounded-xl bg-brandGreen hover:bg-brandGreen-dark text-white text-xs font-extrabold shadow transition"
              >
                {busy ? 'Booking via Swiggy Dineout MCP...' : `Confirm Table • Unlock ${selectedVenue.studentDeal}`}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
