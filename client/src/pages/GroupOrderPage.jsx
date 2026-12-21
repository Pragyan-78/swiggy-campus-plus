import React, { useEffect, useState, useCallback } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  Users,
  Plus,
  Copy,
  Check,
  UserPlus,
  Trash2,
  Lock,
  CheckCircle2,
  Clock,
  IndianRupee,
  Sparkles,
  ExternalLink,
  Radio,
} from 'lucide-react';
import { apiRequest } from '../lib/api.js';
import { getSocket } from '../lib/socket.js';
import { useAuth } from '../context/AuthContext.jsx';
import { NIT_SILCHAR_HOSTELS, getDropPointForHostel } from '../lib/hostels.js';
import { useMcp } from '../context/McpContext.jsx';

const FRIEND_NAMES = ['Ananya Roy', 'Siddharth Rao', 'Tanvi Joshi', 'Kabir Malhotra', 'Neha Kapoor', 'Vikram Das'];

export default function GroupOrderPage({ onToast, pendingGroupItem, clearPendingGroupItem }) {
  const { user, selectedHostel, setSelectedHostel } = useAuth();
  const { refreshMcp } = useMcp();

  const [groups, setGroups] = useState([]);
  const [activeCode, setActiveCode] = useState('');
  const [restaurants, setRestaurants] = useState([]);
  const [menuItems, setMenuItems] = useState([]);
  const [showCreate, setShowCreate] = useState(false);
  const [copied, setCopied] = useState(false);
  const [socketConnected, setSocketConnected] = useState(false);
  const [busy, setBusy] = useState(false);

  const [createForm, setCreateForm] = useState({
    title: 'BH-9 Late-Night Biryani Pool',
    hostelName: selectedHostel || user?.hostel || 'BH-9 (Mega Hostel)',
    dropPoint: getDropPointForHostel(selectedHostel || user?.hostel || 'BH-9 (Mega Hostel)'),
    restaurantSlug: 'bapu-biryani-house',
    lockMinutes: 25,
  });

  useEffect(() => {
    if (selectedHostel) {
      setCreateForm((prev) => ({
        ...prev,
        hostelName: selectedHostel,
        dropPoint: getDropPointForHostel(selectedHostel),
      }));
    }
  }, [selectedHostel]);

  const activeGroup = groups.find((g) => g.code === activeCode) || groups[0] || null;

  const loadGroups = useCallback(async () => {
    try {
      const [gRes, rRes] = await Promise.all([apiRequest('/api/group-orders'), apiRequest('/api/meals/restaurants')]);
      const list = gRes.groupOrders || [];
      setGroups(list);
      setRestaurants(rRes.restaurants || []);
      if (!activeCode && list.length > 0) setActiveCode(list[0].code);
    } catch (err) {
      onToast(err.message, 'error');
    }
  }, [activeCode, onToast]);

  useEffect(() => {
    loadGroups();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Load menu for currently selected group's restaurant
  useEffect(() => {
    if (!activeGroup?.restaurantSlug) return;
    apiRequest(`/api/meals/restaurants/${activeGroup.restaurantSlug}/menu`)
      .then((res) => {
        setMenuItems(res.items || []);
        refreshMcp();
      })
      .catch(() => setMenuItems([]));
  }, [activeGroup?.restaurantSlug, refreshMcp]);

  // If user clicked "Add to Group" from Discover page, auto-add item
  useEffect(() => {
    if (pendingGroupItem && activeGroup) {
      handleAddItem(pendingGroupItem.sku);
      clearPendingGroupItem?.();
    }
  }, [pendingGroupItem, activeGroup?.code]); // eslint-disable-line react-hooks/exhaustive-deps

  // Real-time Socket.IO subscription
  useEffect(() => {
    if (!activeGroup?.code) return;
    const socket = getSocket();
    const onConnect = () => setSocketConnected(true);
    const onDisconnect = () => setSocketConnected(false);
    const onUpdate = (updated) => {
      setGroups((prev) => {
        const exists = prev.some((g) => g.code === updated.code);
        return exists ? prev.map((g) => (g.code === updated.code ? updated : g)) : [updated, ...prev];
      });
    };

    setSocketConnected(socket.connected);
    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('group:updated', onUpdate);
    socket.emit('group:join', activeGroup.code);

    return () => {
      socket.emit('group:leave', activeGroup.code);
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off('group:updated', onUpdate);
    };
  }, [activeGroup?.code]);

  const updateGroupState = (updated) => {
    setGroups((prev) => {
      const exists = prev.some((g) => g.code === updated.code);
      return exists ? prev.map((g) => (g.code === updated.code ? updated : g)) : [updated, ...prev];
    });
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await apiRequest('/api/group-orders', {
        method: 'POST',
        body: JSON.stringify(createForm),
      });
      updateGroupState(res.groupOrder);
      setActiveCode(res.groupOrder.code);
      setShowCreate(false);
      refreshMcp();
      onToast(`Created SquadCart #${res.groupOrder.code}! Share QR with friends.`);
    } catch (err) {
      onToast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleAddItem = async (itemSku, memberObj = null) => {
    if (!activeGroup) return;
    setBusy(true);
    try {
      const res = await apiRequest(`/api/group-orders/${activeGroup.code}/items`, {
        method: 'POST',
        body: JSON.stringify({
          itemSku,
          quantity: 1,
          ...(memberObj ? { memberId: memberObj.userId, memberName: memberObj.name } : {}),
        }),
      });
      updateGroupState(res.groupOrder);
      refreshMcp();
      onToast('Added item to shared hostel cart!');
    } catch (err) {
      onToast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleRemoveItem = async (itemId) => {
    if (!activeGroup) return;
    try {
      const res = await apiRequest(`/api/group-orders/${activeGroup.code}/items/${itemId}`, { method: 'DELETE' });
      updateGroupState(res.groupOrder);
    } catch (err) {
      onToast(err.message, 'error');
    }
  };

  const handleSimulateFriend = async () => {
    if (!activeGroup) return;
    setBusy(true);
    try {
      const randomName = FRIEND_NAMES[Math.floor(Math.random() * FRIEND_NAMES.length)];
      const res = await apiRequest(`/api/group-orders/${activeGroup.code}/join`, {
        method: 'POST',
        body: JSON.stringify({ memberName: randomName, addRandomItem: true }),
      });
      updateGroupState(res.groupOrder);
      onToast(`${res.joinedMember.name} joined via QR & added an item!`);
    } catch (err) {
      onToast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleTogglePaid = async (memberId) => {
    if (!activeGroup) return;
    try {
      const res = await apiRequest(`/api/group-orders/${activeGroup.code}/settle`, {
        method: 'POST',
        body: JSON.stringify({ memberId }),
      });
      updateGroupState(res.groupOrder);
    } catch (err) {
      onToast(err.message, 'error');
    }
  };

  const handleProgressStatus = async (status) => {
    if (!activeGroup) return;
    try {
      const res = await apiRequest(`/api/group-orders/${activeGroup.code}/status`, {
        method: 'POST',
        body: JSON.stringify({ status }),
      });
      updateGroupState(res.groupOrder);
      onToast(`Group order marked ${status.toUpperCase()}!`);
    } catch (err) {
      onToast(err.message, 'error');
    }
  };

  const inviteUrl = activeGroup ? `${window.location.origin}/?group=${activeGroup.code}` : '';

  const copyInvite = () => {
    navigator.clipboard?.writeText(inviteUrl).catch(() => {});
    setCopied(true);
    onToast('Invite link copied! Share on Hostel WhatsApp group.');
    setTimeout(() => setCopied(false), 2000);
  };

  const split = activeGroup?.split;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-ink flex items-center gap-2">
            <Users className="w-6 h-6 text-swiggy-500" />
            Hostel SquadCart
            <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
              <Radio className={`w-3 h-3 ${socketConnected ? 'animate-pulse' : ''}`} />
              {socketConnected ? 'Live Sync' : 'Polling'}
            </span>
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            One friend creates a pool • Roommates scan QR to add food • Delivery fee & bill split automatically.
          </p>
        </div>

        <button
          onClick={() => setShowCreate((v) => !v)}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-swiggy-500 hover:bg-swiggy-600 text-white text-xs font-bold shadow transition"
        >
          <Plus className="w-4 h-4" /> Create Hostel Pool
        </button>
      </div>

      {/* Create New Group Order Form */}
      {showCreate && (
        <form onSubmit={handleCreate} className="bg-white rounded-2xl border border-swiggy-200 p-5 shadow-card grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3 animate-slide-up">
          <input
            required
            placeholder="Pool title"
            value={createForm.title}
            onChange={(e) => setCreateForm({ ...createForm, title: e.target.value })}
            className="px-3 py-2.5 rounded-xl bg-slate-100 text-xs font-semibold lg:col-span-2"
          />
          <select
            aria-label="Select NIT Silchar Hostel"
            value={createForm.hostelName}
            onChange={(e) => {
              const nextHostel = e.target.value;
              setSelectedHostel(nextHostel);
              setCreateForm({
                ...createForm,
                hostelName: nextHostel,
                dropPoint: getDropPointForHostel(nextHostel),
              });
            }}
            className="px-3 py-2.5 rounded-xl bg-slate-100 text-xs font-semibold"
          >
            {NIT_SILCHAR_HOSTELS.map((group) => (
              <optgroup key={group.group} label={`NIT Silchar — ${group.group}`}>
                {group.options.map((h) => (
                  <option key={h.value} value={h.value}>
                    {h.label}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
          <select
            value={createForm.restaurantSlug}
            onChange={(e) => setCreateForm({ ...createForm, restaurantSlug: e.target.value })}
            className="px-3 py-2.5 rounded-xl bg-slate-100 text-xs font-semibold"
          >
            {restaurants.map((r) => (
              <option key={r.slug} value={r.slug}>
                {r.name}
              </option>
            ))}
          </select>
          <button
            disabled={busy}
            type="submit"
            className="px-4 py-2.5 rounded-xl bg-ink text-white text-xs font-extrabold hover:bg-slate-800 transition"
          >
            Launch QR Pool
          </button>
        </form>
      )}

      {/* Room Switcher */}
      <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
        {groups.map((g) => (
          <button
            key={g.code}
            onClick={() => setActiveCode(g.code)}
            className={`shrink-0 px-4 py-2.5 rounded-2xl border text-left transition ${
              activeGroup?.code === g.code
                ? 'bg-ink text-white border-ink shadow'
                : 'bg-white text-ink border-slate-200 hover:border-swiggy-400'
            }`}
          >
            <div className="flex items-center gap-2 text-xs font-bold">
              <span>#{g.code}</span>
              <span
                className={`text-[10px] px-1.5 py-0.5 rounded-full uppercase ${
                  g.status === 'open'
                    ? 'bg-emerald-500/20 text-emerald-400'
                    : 'bg-amber-500/20 text-amber-300'
                }`}
              >
                {g.status}
              </span>
            </div>
            <div className={`text-[11px] truncate max-w-[200px] ${activeGroup?.code === g.code ? 'text-slate-300' : 'text-slate-500'}`}>
              {g.title}
            </div>
          </button>
        ))}
      </div>

      {activeGroup && split && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Column: QR Invite + Menu Picker */}
          <div className="lg:col-span-5 space-y-5">
            {/* QR Code Card */}
            <div className="bg-white rounded-3xl border border-slate-200/80 shadow-card p-5 space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-swiggy-600">
                    {activeGroup.hostelName}
                  </span>
                  <h2 className="text-lg font-extrabold text-ink">{activeGroup.title}</h2>
                  <div className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                    <Clock className="w-3.5 h-3.5" />
                    Drop: {activeGroup.dropPoint} • {activeGroup.restaurantName}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-4 bg-orange-50/70 border border-swiggy-200/80 rounded-2xl p-4">
                <div className="bg-white p-2 rounded-xl shadow-sm shrink-0">
                  <QRCodeSVG value={inviteUrl} size={96} level="M" />
                </div>
                <div className="space-y-2 min-w-0">
                  <div className="text-xs font-extrabold text-ink">Scan to join SquadCart</div>
                  <div className="font-mono text-sm font-black text-swiggy-600 bg-white px-2.5 py-1 rounded-lg border border-swiggy-200 inline-block">
                    CODE: {activeGroup.code}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      onClick={copyInvite}
                      className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-ink text-white text-[11px] font-bold"
                    >
                      {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                      {copied ? 'Copied' : 'Copy Link'}
                    </button>
                    <button
                      disabled={busy || activeGroup.status !== 'open'}
                      onClick={handleSimulateFriend}
                      className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold disabled:opacity-50"
                    >
                      <UserPlus className="w-3 h-3" />
                      Demo: Friend Joins
                    </button>
                  </div>
                </div>
              </div>

              {/* Savings Callout Banner */}
              <div className="rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 text-white p-4 flex items-center justify-between">
                <div>
                  <div className="text-[11px] font-semibold text-emerald-100">Squad Total Savings vs Solo</div>
                  <div className="text-2xl font-extrabold">₹{split.totalSavings} saved</div>
                  <div className="text-[11px] text-emerald-100">
                    Delivery dropped ₹{split.soloDeliveryEach} → <strong>₹{split.pooledDeliveryEach}/student</strong>
                  </div>
                </div>
                <Sparkles className="w-9 h-9 text-emerald-200 opacity-80" />
              </div>
            </div>

            {/* Restaurant Quick Menu Add */}
            <div className="bg-white rounded-3xl border border-slate-200/80 shadow-card p-5 space-y-3">
              <h3 className="font-extrabold text-sm text-ink">
                Add from {activeGroup.restaurantName}
              </h3>
              <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                {menuItems.map((it) => (
                  <div key={it.sku} className="p-2.5 rounded-2xl bg-slate-50 border border-slate-200/70 flex items-center justify-between gap-2.5 hover:border-swiggy-300 transition">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <img
                        src={it.imageUrl || '/images/biryani.jpg'}
                        alt={it.name}
                        className="w-12 h-12 rounded-xl object-cover shrink-0 border border-slate-200"
                      />
                      <div className="min-w-0">
                        <div className="font-bold text-xs text-ink truncate">{it.name}</div>
                        <div className="text-[11px] text-slate-500">
                          ₹{it.basePrice} • {it.portionGrams}g • {it.diet}
                        </div>
                      </div>
                    </div>
                    <button
                      disabled={busy || activeGroup.status !== 'open'}
                      onClick={() => handleAddItem(it.sku)}
                      className="shrink-0 px-3 py-1.5 rounded-xl bg-white border border-slate-300 text-brandGreen hover:bg-brandGreen hover:text-white hover:border-brandGreen text-[11px] font-extrabold transition disabled:opacity-50"
                    >
                      + ADD
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right Column: Auto Bill Split + Live Status */}
          <div className="lg:col-span-7 space-y-5">
            <div className="bg-white rounded-3xl border border-slate-200/80 shadow-card p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-lg font-extrabold text-ink flex items-center gap-2">
                    <IndianRupee className="w-5 h-5 text-emerald-600" />
                    Automatic Fair Bill Split
                  </h3>
                  <p className="text-xs text-slate-500">
                    Each friend pays their own food + proportional GST + equal share of pooled delivery & packaging.
                  </p>
                </div>
                <span className="text-xs font-bold bg-slate-100 text-ink px-3 py-1 rounded-full">
                  {split.paidCount} / {split.orderingMemberCount} settled
                </span>
              </div>

              {/* Per-Student Split Cards */}
              <div className="space-y-3">
                {split.breakdown.map((m) => (
                  <div key={m.userId} className="rounded-2xl border border-slate-200 p-4 bg-slate-50/70 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <span className="w-9 h-9 rounded-full bg-ink text-white text-xs font-bold flex items-center justify-center shrink-0">
                          {m.avatar}
                        </span>
                        <div>
                          <div className="font-bold text-sm text-ink flex items-center gap-1.5">
                            {m.name}
                            {m.isHost && (
                              <span className="text-[10px] px-1.5 py-0.5 rounded bg-swiggy-100 text-swiggy-700 font-bold">
                                HOST
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            Room {m.room || '—'} • Saves ₹{m.savedVsSolo} vs ordering solo
                          </div>
                        </div>
                      </div>

                      <div className="text-right">
                        <div className="text-lg font-extrabold text-ink">₹{m.finalPayable}</div>
                        <button
                          onClick={() => handleTogglePaid(m.userId)}
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold transition ${
                            m.paymentStatus === 'paid'
                              ? 'bg-emerald-100 text-emerald-700'
                              : 'bg-amber-100 text-amber-800 hover:bg-amber-200'
                          }`}
                        >
                          <CheckCircle2 className="w-3 h-3" />
                          {m.paymentStatus === 'paid' ? 'Paid via UPI' : 'Mark Paid'}
                        </button>
                      </div>
                    </div>

                    {/* Member's Items */}
                    {m.items.length > 0 ? (
                      <div className="space-y-1 pl-11">
                        {m.items.map((it) => (
                          <div key={it._id} className="flex items-center justify-between text-xs text-slate-700">
                            <span>
                              {it.quantity}× {it.name}
                            </span>
                            <div className="flex items-center gap-2">
                              <span className="font-semibold">₹{it.lineTotal}</span>
                              {activeGroup.status === 'open' && (
                                <button
                                  onClick={() => handleRemoveItem(it._id)}
                                  className="text-slate-400 hover:text-red-500"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                        <div className="pt-1.5 mt-1 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                          <span>
                            Food ₹{m.itemSubtotal} − Disc ₹{m.discountShare} + GST ₹{m.gstShare} + Split Fee ₹{m.sharedFeeShare}
                          </span>
                          {m.upiLink && m.paymentStatus !== 'paid' && (
                            <a
                              href={m.upiLink}
                              className="inline-flex items-center gap-1 font-bold text-indigo-600 hover:underline"
                            >
                              UPI ₹{m.finalPayable} <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                        </div>
                      </div>
                    ) : (
                      <div className="pl-11 text-[11px] text-slate-400 italic">Joined — hasn&apos;t added food yet.</div>
                    )}
                  </div>
                ))}
              </div>

              {/* Order Summary Total */}
              <div className="rounded-2xl bg-ink text-white p-4 space-y-1.5 text-xs">
                <div className="flex justify-between text-slate-300">
                  <span>Combined Items Subtotal</span>
                  <span>₹{split.itemsSubtotal}</span>
                </div>
                <div className="flex justify-between text-emerald-400 font-semibold">
                  <span>Squad Discount ({split.groupDiscountPct}%)</span>
                  <span>−₹{split.totalGroupDiscount}</span>
                </div>
                <div className="flex justify-between text-slate-300">
                  <span>Shared Delivery + Packaging + Platform</span>
                  <span>₹{split.totalSharedFees}</span>
                </div>
                <div className="flex justify-between text-slate-300">
                  <span>GST (5%)</span>
                  <span>₹{split.totalGst}</span>
                </div>
                <div className="flex justify-between text-base font-extrabold border-t border-white/15 pt-2">
                  <span>Pooled Grand Total</span>
                  <span>₹{split.grandTotal}</span>
                </div>
              </div>

              {/* Workflow Status Actions */}
              <div className="flex flex-wrap gap-2">
                {activeGroup.status === 'open' && (
                  <button
                    onClick={() => handleProgressStatus('locked')}
                    className="flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold transition"
                  >
                    <Lock className="w-4 h-4" /> Lock Cart & Collect UPI
                  </button>
                )}
                {(activeGroup.status === 'open' || activeGroup.status === 'locked') && (
                  <button
                    onClick={() => handleProgressStatus('ordered')}
                    className="flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-swiggy-500 hover:bg-swiggy-600 text-white text-xs font-bold transition"
                  >
                    <CheckCircle2 className="w-4 h-4" /> Place Pooled Order
                  </button>
                )}
                {activeGroup.status === 'ordered' && (
                  <button
                    onClick={() => handleProgressStatus('delivered')}
                    className="flex-1 py-2.5 px-4 rounded-xl bg-emerald-600 text-white text-xs font-bold"
                  >
                    Mark Delivered at Hostel Gate
                  </button>
                )}
                {activeGroup.status === 'delivered' && (
                  <div className="w-full py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-center text-xs font-bold">
                    ✅ Delivered to {activeGroup.dropPoint} — ₹{split.totalSavings} saved by hostel squad!
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
