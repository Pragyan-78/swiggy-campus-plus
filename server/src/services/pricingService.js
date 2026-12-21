/**
 * TruePrice™ Calculator
 * Computes the REAL all-inclusive payable price a student sees at checkout:
 * basePrice + deliveryFee + packagingFee + platformFee + GST - bestCouponDiscount
 */
export function calculateTruePrice(item, restaurant, options = {}) {
  const quantity = options.quantity || 1;
  const isPassMember = Boolean(options.isPassMember);
  const isGroupBatched = Boolean(options.isGroupBatched);

  const subtotal = item.basePrice * quantity;
  const baseDeliveryFee = restaurant?.deliveryFee ?? 18;
  const basePackagingFee = restaurant?.packagingFee ?? 5;
  const platformFee = isPassMember ? 0 : 4;

  let deliveryFee = baseDeliveryFee;
  if (isPassMember || subtotal >= (restaurant?.freeDeliveryAbove ?? 199)) {
    deliveryFee = 0;
  } else if (isGroupBatched) {
    deliveryFee = Math.round(baseDeliveryFee / (options.groupSize || 3));
  } else if (subtotal <= 60) {
    // Campus micro-drop subsidy for pocket meals under ₹50–₹60
    deliveryFee = Math.min(baseDeliveryFee, 8);
  }

  const packagingFee = isPassMember ? 0 : Math.min(basePackagingFee, subtotal <= 50 ? 2 : basePackagingFee);

  // Apply restaurant coupon when eligible
  const discountPct = restaurant?.couponDiscountPct ?? 0;
  const maxDiscount = restaurant?.couponMaxDiscount ?? 0;
  const rawDiscount = Math.round((subtotal * discountPct) / 100);
  const couponDiscount = Math.min(rawDiscount, maxDiscount, Math.max(0, subtotal - 20));

  const discountedSubtotal = subtotal - couponDiscount;
  const gst = Math.round(discountedSubtotal * 0.05);

  const totalPrice = Math.max(1, discountedSubtotal + deliveryFee + packagingFee + platformFee + gst);
  const mrpTotal = (item.mrp || Math.round(item.basePrice * 1.3)) * quantity + baseDeliveryFee + basePackagingFee + 4;
  const savings = Math.max(0, mrpTotal - totalPrice);

  // Value-for-money metrics for students
  const portionGrams = (item.portionGrams || 300) * quantity;
  const calories = (item.calories || 400) * quantity;
  const proteinGrams = (item.proteinGrams || 10) * quantity;

  const gramsPerRupee = Number((portionGrams / totalPrice).toFixed(2));
  const kcalPerRupee = Number((calories / totalPrice).toFixed(2));
  const proteinPerRupee = Number((proteinGrams / totalPrice).toFixed(2));

  // Composite value score (0 - 100)
  const rawValueScore =
    Math.min(1, kcalPerRupee / 8.5) * 35 +
    Math.min(1, gramsPerRupee / 6.2) * 30 +
    Math.min(1, proteinPerRupee / 0.28) * 20 +
    Math.min(1, (item.rating || 4.2) / 5) * 15;
  const valueScore = Math.round(rawValueScore);

  return {
    basePrice: subtotal,
    deliveryFee,
    packagingFee,
    platformFee,
    gst,
    couponCode: couponDiscount > 0 ? restaurant?.couponCode || 'CAMPUS' : null,
    couponDiscount,
    totalPrice,
    mrpTotal,
    savings,
    portionGrams,
    calories,
    proteinGrams,
    gramsPerRupee,
    kcalPerRupee,
    proteinPerRupee,
    valueScore,
  };
}
