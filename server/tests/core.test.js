import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateTruePrice } from '../src/services/pricingService.js';
import { computeGroupBillSplit } from '../src/services/groupOrderService.js';
import { parseCravingPrompt, rankMealsForStudent } from '../src/services/aiRecommender.js';
import { calculatePauseExtension } from '../src/services/subscriptionService.js';
import { SEED_RESTAURANTS, SEED_MENU_ITEMS, DEMO_USER } from '../src/data/seedData.js';

test('TruePrice calculator includes delivery, packaging, GST, coupon, and value score', () => {
  const item = SEED_MENU_ITEMS.find((i) => i.sku === 'maa-rajma-chawal');
  const rest = SEED_RESTAURANTS.find((r) => r.slug === item.restaurantSlug);
  const pricing = calculateTruePrice(item, rest);

  assert.ok(pricing.totalPrice > 0);
  assert.ok(pricing.totalPrice <= 100, `Expected Rajma Chawal TruePrice <= 100, got ${pricing.totalPrice}`);
  assert.equal(pricing.couponCode, 'CAMPUS20');
  assert.ok(pricing.kcalPerRupee > 5);
  assert.ok(pricing.valueScore >= 60);
});

test('Group order bill split fairly divides shared fees and computes solo savings', () => {
  const group = {
    code: 'TEST01',
    deliveryFeeSolo: 30,
    packagingFeeTotal: 15,
    platformFee: 6,
    groupDiscountPct: 10,
    members: [
      { userId: 'u1', name: 'Asha', isHost: true, paymentStatus: 'paid' },
      { userId: 'u2', name: 'Bala', isHost: false, paymentStatus: 'pending' },
      { userId: 'u3', name: 'Chetan', isHost: false, paymentStatus: 'pending' },
    ],
    items: [
      { _id: '1', itemSku: 'a', name: 'Biryani', unitPrice: 120, quantity: 1, addedById: 'u1', addedByName: 'Asha' },
      { _id: '2', itemSku: 'b', name: 'Thali', unitPrice: 100, quantity: 1, addedById: 'u2', addedByName: 'Bala' },
      { _id: '3', itemSku: 'c', name: 'Roll', unitPrice: 140, quantity: 1, addedById: 'u3', addedByName: 'Chetan' },
    ],
  };

  const split = computeGroupBillSplit(group);
  assert.equal(split.itemsSubtotal, 360);
  assert.equal(split.orderingMemberCount, 3);
  assert.ok(split.totalSavings > 0, 'Pooled order must save money over solo orders');
  assert.ok(split.breakdown[2].finalPayable > split.breakdown[1].finalPayable, 'Higher item price should pay more');
  assert.ok(split.breakdown[0].upiLink.startsWith('upi://pay?'));
});

test('Craving prompt parser extracts budget, diet, protein, and late-night signals', () => {
  const parsed = parseCravingPrompt('high protein veg dinner under ₹140 for late night study');
  assert.equal(parsed.budget, 140);
  assert.equal(parsed.diet, 'veg');
  assert.equal(parsed.highProtein, true);
  assert.equal(parsed.mealWindow, 'late-night');
});

test('AI ranker respects budget ceiling and returns explainable reasons', () => {
  const out = rankMealsForStudent({
    items: SEED_MENU_ITEMS,
    restaurants: SEED_RESTAURANTS,
    user: DEMO_USER,
    orders: [],
    budget: 100,
    diet: 'veg',
  });
  assert.ok(out.results.length > 0);
  for (const meal of out.results) {
    assert.ok(meal.pricing.totalPrice <= 100);
    assert.equal(meal.diet, 'veg');
    assert.ok(meal.aiReasons.length > 0);
  }
});

test('Subscription pause accurately extends expiry date', () => {
  const startExpiry = '2026-12-30T00:00:00.000Z';
  const { days, newValidUntil } = calculatePauseExtension(startExpiry, '2026-12-22', '2026-12-26');
  assert.equal(days, 5);
  assert.equal(newValidUntil.toISOString().slice(0, 10), '2027-01-04');
});
