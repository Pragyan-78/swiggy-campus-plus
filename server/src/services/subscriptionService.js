import { SUBSCRIPTION_PLANS } from '../data/seedData.js';

export function getPlans() {
  return SUBSCRIPTION_PLANS;
}

export function getPlanById(planId) {
  return SUBSCRIPTION_PLANS.find((p) => p.id === planId) || null;
}

export function calculatePauseExtension(validUntil, startDateStr, endDateStr) {
  const start = new Date(startDateStr);
  const end = new Date(endDateStr);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end < start) {
    throw new Error('Please choose a valid pause date range.');
  }
  const days = Math.max(1, Math.min(30, Math.round((end - start) / 86400000) + 1));
  const currentExpiry = new Date(validUntil);
  const newValidUntil = new Date(currentExpiry.getTime() + days * 86400000);
  return { days, newValidUntil };
}

export function summarizeSubscription(sub) {
  if (!sub) return null;
  const used = Math.max(0, sub.totalMeals - sub.mealsRemaining);
  const totalPausedDays = (sub.pauseHistory || []).reduce((acc, p) => acc + (p.days || 0), 0);
  const estimatedRetailValue = sub.totalMeals * 140;
  const estimatedSavings = Math.max(0, estimatedRetailValue - sub.pricePaid);
  return {
    ...sub,
    mealsUsed: used,
    progressPct: Math.round((used / Math.max(1, sub.totalMeals)) * 100),
    perMealEffective: Math.round(sub.pricePaid / Math.max(1, sub.totalMeals)),
    totalPausedDays,
    estimatedSavings,
  };
}
