/**
 * Automatic Hostel / PG Group Order Bill Split Calculator
 * Ensures fair, transparent splits:
 * - Each student pays their own item subtotal (minus proportional group discount)
 * - Shared delivery + packaging + platform fees are split evenly among ordering members
 * - GST (5%) is proportional to each student's discounted subtotal
 * - Clearly shows how much EACH student saves vs ordering solo!
 */
export function computeGroupBillSplit(groupOrder) {
  const members = groupOrder.members || [];
  const items = groupOrder.items || [];

  const memberMap = new Map();
  for (const m of members) {
    memberMap.set(String(m.userId), {
      userId: String(m.userId),
      name: m.name,
      avatar: m.avatar || m.name.slice(0, 2).toUpperCase(),
      room: m.room || '',
      isHost: Boolean(m.isHost),
      paymentStatus: m.paymentStatus || 'pending',
      items: [],
      itemSubtotal: 0,
      discountShare: 0,
      gstShare: 0,
      sharedFeeShare: 0,
      soloEstimatedTotal: 0,
      finalPayable: 0,
      savedVsSolo: 0,
      upiLink: '',
    });
  }

  let itemsSubtotal = 0;
  for (const it of items) {
    const lineTotal = Number(it.unitPrice) * Number(it.quantity || 1);
    itemsSubtotal += lineTotal;
    const key = String(it.addedById);
    if (!memberMap.has(key)) {
      memberMap.set(key, {
        userId: key,
        name: it.addedByName || 'Hostel Friend',
        avatar: (it.addedByName || 'HF').slice(0, 2).toUpperCase(),
        room: '',
        isHost: false,
        paymentStatus: 'pending',
        items: [],
        itemSubtotal: 0,
        discountShare: 0,
        gstShare: 0,
        sharedFeeShare: 0,
        soloEstimatedTotal: 0,
        finalPayable: 0,
        savedVsSolo: 0,
        upiLink: '',
      });
    }
    const entry = memberMap.get(key);
    entry.items.push({
      _id: it._id,
      itemSku: it.itemSku,
      name: it.name,
      diet: it.diet,
      quantity: it.quantity || 1,
      unitPrice: it.unitPrice,
      lineTotal,
    });
    entry.itemSubtotal += lineTotal;
  }

  const activeOrderers = [...memberMap.values()].filter((m) => m.itemSubtotal > 0);
  const splitCount = Math.max(1, activeOrderers.length);

  const deliveryFeeSolo = Number(groupOrder.deliveryFeeSolo ?? 24);
  const packagingFeeTotal = Number(groupOrder.packagingFeeTotal ?? 12);
  const platformFee = Number(groupOrder.platformFee ?? 6);
  const discountPct = Number(groupOrder.groupDiscountPct ?? 10);

  // Free delivery unlock if pooled subtotal >= ₹350
  const groupDeliveryFee = itemsSubtotal >= 350 ? Math.round(deliveryFeeSolo * 0.4) : deliveryFeeSolo;
  const totalSharedFees = groupDeliveryFee + packagingFeeTotal + platformFee;
  const totalGroupDiscount = itemsSubtotal >= 200 ? Math.round((itemsSubtotal * discountPct) / 100) : 0;
  const totalDiscountedSubtotal = Math.max(0, itemsSubtotal - totalGroupDiscount);
  const totalGst = Math.round(totalDiscountedSubtotal * 0.05);
  const grandTotal = totalDiscountedSubtotal + totalSharedFees + totalGst;

  // Individual solo comparison
  const soloFeePerPerson = deliveryFeeSolo + Math.round(packagingFeeTotal / Math.max(1, Math.min(2, splitCount))) + 4;
  let totalSoloEstimate = 0;

  const perFeeShare = totalSharedFees / splitCount;
  for (const m of memberMap.values()) {
    if (m.itemSubtotal <= 0) continue;
    const proportion = itemsSubtotal > 0 ? m.itemSubtotal / itemsSubtotal : 1 / splitCount;
    m.discountShare = Math.round(totalGroupDiscount * proportion);
    const discounted = m.itemSubtotal - m.discountShare;
    m.gstShare = Math.round(discounted * 0.05);
    m.sharedFeeShare = Math.round(perFeeShare);
    m.finalPayable = Math.max(1, discounted + m.gstShare + m.sharedFeeShare);

    m.soloEstimatedTotal = m.itemSubtotal + soloFeePerPerson + Math.round(m.itemSubtotal * 0.05);
    m.savedVsSolo = Math.max(0, m.soloEstimatedTotal - m.finalPayable);
    totalSoloEstimate += m.soloEstimatedTotal;

    const note = encodeURIComponent(`Swiggy Campus ${groupOrder.code} - ${m.name}`);
    m.upiLink = `upi://pay?pa=swiggycampus@icici&pn=Swiggy%20Campus%20Pool&am=${m.finalPayable}&cu=INR&tn=${note}`;
  }

  const totalSavings = Math.max(0, totalSoloEstimate - grandTotal);

  return {
    itemsSubtotal,
    groupDiscountPct: itemsSubtotal >= 200 ? discountPct : 0,
    totalGroupDiscount,
    groupDeliveryFee,
    packagingFeeTotal,
    platformFee,
    totalSharedFees,
    totalGst,
    grandTotal,
    soloDeliveryEach: deliveryFeeSolo,
    pooledDeliveryEach: Math.round(groupDeliveryFee / splitCount),
    totalSoloEstimate,
    totalSavings,
    avgSavingPerStudent: Math.round(totalSavings / splitCount),
    orderingMemberCount: activeOrderers.length,
    totalMemberCount: memberMap.size,
    paidCount: [...memberMap.values()].filter((m) => m.paymentStatus === 'paid' && m.itemSubtotal > 0).length,
    breakdown: [...memberMap.values()],
  };
}
