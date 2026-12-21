import express from 'express';
import { z } from 'zod';
import { repo } from '../services/repository.js';
import { getPlans, getPlanById, calculatePauseExtension, summarizeSubscription } from '../services/subscriptionService.js';
import { DEMO_USER } from '../data/seedData.js';
import { optionalAuth } from '../middleware/auth.js';
import { asyncHandler, validate } from '../middleware/errorHandler.js';

const router = express.Router();

function resolveUserId(req) {
  return req.user ? String(req.user._id) : DEMO_USER._id;
}

router.get(
  '/plans',
  asyncHandler(async (_req, res) => {
    const eligibleItems = await repo.getMenuItems({ subscriptionOnly: true });
    res.json({
      plans: getPlans(),
      eligibleMeals: eligibleItems,
    });
  })
);

router.get(
  '/me',
  optionalAuth,
  asyncHandler(async (req, res) => {
    const sub = await repo.getSubscriptionByUser(resolveUserId(req));
    res.json({ subscription: summarizeSubscription(sub) });
  })
);

const enrollSchema = z.object({
  planId: z.string(),
  dietPreference: z.enum(['veg', 'egg', 'non-veg']).default('veg'),
  vacationMode: z.boolean().default(false),
  hostelStayConfirmed: z.boolean().default(false),
});

router.post(
  '/enroll',
  optionalAuth,
  validate(enrollSchema),
  asyncHandler(async (req, res) => {
    const plan = getPlanById(req.body.planId);
    if (!plan) return res.status(404).json({ error: 'Subscription plan not found.' });

    const start = new Date();
    const validUntil = new Date(start.getTime() + plan.validityDays * 86400000);
    const userId = resolveUserId(req);

    const saved = await repo.upsertSubscription(userId, {
      planId: plan.id,
      planName: plan.name,
      cadence: plan.cadence,
      pricePaid: plan.price,
      totalMeals: plan.meals,
      mealsRemaining: plan.meals,
      status: 'active',
      dietPreference: req.body.dietPreference,
      vacationMode: Boolean(req.body.vacationMode || plan.vacationModeDefault),
      hostelStayConfirmed: Boolean(req.body.hostelStayConfirmed),
      startDate: start.toISOString(),
      validUntil: validUntil.toISOString(),
      pauseHistory: [],
      redemptions: [],
    });

    res.status(201).json({ subscription: summarizeSubscription(saved) });
  })
);

const pauseSchema = z.object({
  startDate: z.string().min(8),
  endDate: z.string().min(8),
  reason: z.string().min(2).max(80).default('Semester Break / Holiday'),
});

router.post(
  '/pause',
  optionalAuth,
  validate(pauseSchema),
  asyncHandler(async (req, res) => {
    const userId = resolveUserId(req);
    const sub = await repo.getSubscriptionByUser(userId);
    if (!sub) return res.status(404).json({ error: 'No active subscription found.' });

    const { days, newValidUntil } = calculatePauseExtension(sub.validUntil, req.body.startDate, req.body.endDate);
    sub.status = 'paused';
    sub.validUntil = newValidUntil.toISOString();
    sub.pauseHistory = [
      {
        startDate: req.body.startDate,
        endDate: req.body.endDate,
        days,
        reason: req.body.reason,
      },
      ...(sub.pauseHistory || []),
    ];

    const saved = await repo.upsertSubscription(userId, sub);
    res.json({ subscription: summarizeSubscription(saved), extendedDays: days });
  })
);

router.post(
  '/resume',
  optionalAuth,
  asyncHandler(async (req, res) => {
    const userId = resolveUserId(req);
    const sub = await repo.getSubscriptionByUser(userId);
    if (!sub) return res.status(404).json({ error: 'No subscription found.' });
    sub.status = 'active';
    const saved = await repo.upsertSubscription(userId, sub);
    res.json({ subscription: summarizeSubscription(saved) });
  })
);

router.post(
  '/vacation-mode',
  optionalAuth,
  asyncHandler(async (req, res) => {
    const userId = resolveUserId(req);
    const sub = await repo.getSubscriptionByUser(userId);
    if (!sub) return res.status(404).json({ error: 'No active subscription found.' });
    sub.vacationMode = Boolean(req.body?.enabled);
    sub.hostelStayConfirmed = Boolean(req.body?.enabled);
    const saved = await repo.upsertSubscription(userId, sub);
    res.json({ subscription: summarizeSubscription(saved) });
  })
);

const redeemSchema = z.object({
  mealSlot: z.enum(['lunch', 'dinner']),
  itemSku: z.string().min(2),
});

router.post(
  '/redeem',
  optionalAuth,
  validate(redeemSchema),
  asyncHandler(async (req, res) => {
    const userId = resolveUserId(req);
    const sub = await repo.getSubscriptionByUser(userId);
    if (!sub) return res.status(404).json({ error: 'No active subscription found.' });
    if (sub.status === 'paused') return res.status(400).json({ error: 'Resume your subscription before redeeming a meal.' });
    if (sub.mealsRemaining <= 0) return res.status(400).json({ error: 'No meal credits left. Renew your MessPass.' });

    const item = await repo.getMenuItemBySku(req.body.itemSku);
    if (!item) return res.status(404).json({ error: 'Selected meal not found.' });

    sub.mealsRemaining -= 1;
    sub.redemptions = [
      {
        mealSlot: req.body.mealSlot,
        itemName: item.name,
        restaurantName: item.restaurantName,
        redeemedAt: new Date().toISOString(),
        status: 'scheduled',
      },
      ...(sub.redemptions || []),
    ];

    const saved = await repo.upsertSubscription(userId, sub);
    await repo.createOrder({
      userId,
      source: 'messpass',
      restaurantSlug: item.restaurantSlug,
      restaurantName: item.restaurantName,
      itemSku: item.sku,
      itemName: item.name,
      diet: item.diet,
      cuisine: item.cuisine,
      quantity: 1,
      basePrice: item.basePrice,
      totalPaid: Math.round(sub.pricePaid / Math.max(1, sub.totalMeals)),
      savedAmount: Math.max(0, item.mrp - Math.round(sub.pricePaid / Math.max(1, sub.totalMeals))),
      status: 'preparing',
    });

    res.json({ subscription: summarizeSubscription(saved) });
  })
);

export default router;
