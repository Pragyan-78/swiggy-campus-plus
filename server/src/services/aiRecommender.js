import { calculateTruePrice } from './pricingService.js';
import { env } from '../config/env.js';

export function detectMealWindow(date = new Date()) {
  // Compute IST hour (UTC+5:30)
  const utcMinutes = date.getUTCHours() * 60 + date.getUTCMinutes();
  const istHour = Math.floor(((utcMinutes + 330) % 1440) / 60);

  if (istHour >= 6 && istHour < 11) return { id: 'breakfast', label: 'Morning Breakfast', hour: istHour };
  if (istHour >= 11 && istHour < 16) return { id: 'lunch', label: 'Lunch Rush', hour: istHour };
  if (istHour >= 16 && istHour < 19) return { id: 'snack', label: 'Evening Chai Break', hour: istHour };
  if (istHour >= 19 && istHour < 23) return { id: 'dinner', label: 'Hostel Dinner', hour: istHour };
  return { id: 'late-night', label: 'Late-Night Study Fuel', hour: istHour };
}

export function rankMealsForStudent({ items, restaurants, user, orders = [], budget, diet, highProteinOnly, mealWindowOverride, vacationMode = false, query = '' }) {
  const restMap = new Map(restaurants.map((r) => [r.slug, r]));
  const mealWindow = mealWindowOverride ? { id: mealWindowOverride, label: mealWindowOverride } : detectMealWindow();

  // Derive user history signals
  const pastBudget = orders.length
    ? Math.round(orders.reduce((s, o) => s + (o.totalPaid || o.basePrice || 100), 0) / orders.length)
    : user?.preferences?.dailyBudget || 120;

  const targetBudget = Number(budget || user?.preferences?.dailyBudget || pastBudget || 150);
  const targetDiet = diet || user?.preferences?.diet || 'all';
  const wantsProtein = Boolean(highProteinOnly || user?.preferences?.highProtein);

  const pastSkus = new Map();
  const pastCuisines = new Map();
  for (const ord of orders) {
    pastSkus.set(ord.itemSku, (pastSkus.get(ord.itemSku) || 0) + 1);
    if (ord.cuisine) pastCuisines.set(ord.cuisine, (pastCuisines.get(ord.cuisine) || 0) + 1);
  }
  const favoriteCuisines = new Set(user?.preferences?.favoriteCuisines || []);
  const qLower = String(query || '').trim().toLowerCase();

  const scored = [];
  for (const item of items) {
    if (item.isGroupCombo) continue; // Single meals for personal discovery
    const rest = restMap.get(item.restaurantSlug);
    if (!rest) continue;
    if (vacationMode && !rest.openInVacation) continue;
    if (targetDiet !== 'all' && item.diet !== targetDiet) {
      // Allow veg items when user selects egg/non-veg? Strictly match if user picked 'veg'
      if (targetDiet === 'veg') continue;
      if (targetDiet === 'egg' && item.diet === 'non-veg') continue;
    }
    if (qLower) {
      const hay = `${item.name} ${item.description} ${item.cuisine} ${item.restaurantName} ${(item.tags || []).join(' ')}`.toLowerCase();
      if (!hay.includes(qLower)) continue;
    }

    const pricing = calculateTruePrice(item, rest);
    if (budget && pricing.totalPrice > Number(budget)) continue;

    // Multi-factor AI Scoring (0 - 100)
    const reasons = [];
    let score = 0;

    // 1. Budget fit (30 pts)
    if (pricing.totalPrice <= targetBudget) {
      const ratio = 1 - pricing.totalPrice / Math.max(targetBudget, 1);
      score += 24 + Math.min(6, ratio * 10);
      if (pricing.totalPrice <= targetBudget * 0.8) {
        reasons.push(`Saves ₹${targetBudget - pricing.totalPrice} under your ₹${targetBudget} budget`);
      } else {
        reasons.push(`Fits your ₹${targetBudget} budget all-inclusive`);
      }
    } else {
      const overPct = (pricing.totalPrice - targetBudget) / targetBudget;
      score += Math.max(0, 18 - overPct * 35);
    }

    // 2. Time-of-day match (18 pts)
    if ((item.mealWindows || []).includes(mealWindow.id)) {
      score += 18;
      if (mealWindow.id === 'late-night' && rest.openLate) {
        reasons.push('Open late for study nights');
      } else if (mealWindow.id === 'breakfast') {
        reasons.push('Ideal quick morning pick');
      }
    } else {
      score += 5;
    }

    // 3. Past order & cuisine affinity (20 pts)
    const skuCount = pastSkus.get(item.sku) || 0;
    const cuisineCount = pastCuisines.get(item.cuisine) || 0;
    if (skuCount > 0) {
      score += 14;
      reasons.push('You ordered & loved this before');
    } else if (cuisineCount > 0 || favoriteCuisines.has(item.cuisine)) {
      score += 10;
      reasons.push(`Matches your ${item.cuisine} taste`);
    } else {
      score += 4;
    }

    // 4. Value & quantity density (18 pts)
    score += Math.round((pricing.valueScore / 100) * 18);
    if (pricing.valueScore >= 72) {
      reasons.push(`High value (${item.portionGrams}g • ${pricing.kcalPerRupee} kcal/₹)`);
    }

    // 5. Protein preference & rating (14 pts)
    if (wantsProtein) {
      if (item.proteinGrams >= 25) {
        score += 10;
        reasons.unshift(`High protein (${item.proteinGrams}g)`);
      } else if (item.proteinGrams >= 18) {
        score += 6;
      }
    } else {
      score += Math.round(((item.rating || 4.2) / 5) * 10);
    }
    if (rest.etaMin <= 18) {
      score += 4;
      reasons.push(`Fast ${rest.etaMin}m hostel drop`);
    } else if (rest.campusPartner) {
      score += 2;
    }

    const matchPercent = Math.min(99, Math.max(58, Math.round(score)));
    scored.push({
      ...item,
      restaurant: {
        slug: rest.slug,
        name: rest.name,
        etaMin: rest.etaMin,
        distanceKm: rest.distanceKm,
        rating: rest.rating,
        area: rest.area,
        openLate: rest.openLate,
        openInVacation: rest.openInVacation,
        campusPartner: rest.campusPartner,
        couponCode: rest.couponCode,
        imageEmoji: rest.imageEmoji,
      },
      pricing,
      aiScore: matchPercent,
      aiReasons: reasons.slice(0, 3),
    });
  }

  scored.sort((a, b) => b.aiScore - a.aiScore || a.pricing.totalPrice - b.pricing.totalPrice);
  return {
    mealWindow,
    avgPastSpend: pastBudget,
    targetBudget,
    results: scored,
  };
}

/**
 * Natural language craving parser for the AI Assistant drawer.
 * Extracts budget, diet, protein intent, meal window, and group intent.
 */
export function parseCravingPrompt(prompt = '') {
  const lower = String(prompt).toLowerCase();

  // Extract budget (e.g., "under 100", "₹120", "below rs 150", "within 80")
  let budget = null;
  const budgetMatch = lower.match(/(?:under|below|within|max|less than|rs\.?|₹)\s*(\d{2,4})/) || lower.match(/(\d{2,4})\s*(?:rs|rupees|inr)/);
  if (budgetMatch) {
    budget = Number(budgetMatch[1]);
  }

  let diet = 'all';
  if (/\b(veg|vegetarian|paneer|dal|dosa|idli|rajma|chole)\b/.test(lower) && !/non[-\s]?veg|chicken/.test(lower)) {
    diet = 'veg';
  } else if (/\b(egg|anda|omelette)\b/.test(lower)) {
    diet = 'egg';
  } else if (/\b(chicken|non[-\s]?veg|mutton|meat)\b/.test(lower)) {
    diet = 'non-veg';
  }

  const highProtein = /\b(protein|gym|workout|healthy|fit|muscle)\b/.test(lower);
  const lateNight = /\b(late|night|midnight|exam|study|2am|1am)\b/.test(lower);
  const groupIntent = /\b(friend|friends|hostel|roommate|group|squad|split|party|3|4)\b/.test(lower);
  const cheapIntent = /\b(cheap|cheapest|broke|pocket|budget|value|filling|max)\b/.test(lower);

  let keyword = '';
  const keywords = ['biryani', 'dosa', 'idli', 'maggi', 'roll', 'paneer', 'rajma', 'dal', 'chole', 'thali', 'bowl', 'chai', 'poha'];
  for (const kw of keywords) {
    if (lower.includes(kw)) {
      keyword = kw;
      break;
    }
  }

  return {
    budget: budget || (cheapIntent ? 100 : null),
    diet,
    highProtein,
    mealWindow: lateNight ? 'late-night' : null,
    groupIntent,
    cheapIntent,
    keyword,
  };
}

export async function generateAiAssistantReply({ prompt, parsed, picks, user }) {
  // Optional live Gemini call if GEMINI_API_KEY is configured
  if (env.geminiApiKey) {
    try {
      const topSummary = picks
        .slice(0, 3)
        .map((p) => `${p.name} (${p.restaurantName}, TruePrice ₹${p.pricing.totalPrice}, ${p.proteinGrams}g protein, ${p.portionGrams}g)`)
        .join('; ');
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(env.geminiApiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [
              {
                parts: [
                  {
                    text: `You are Swiggy Campus AI for college student ${user?.name || 'student'}. User asked: "${prompt}". Based on Swiggy MCP tool results: ${topSummary}. Reply in 2 crisp friendly sentences mentioning exact ₹ TruePrice (delivery included) and why it's great value. Do not use markdown tables.`,
                  },
                ],
              },
            ],
          }),
        }
      );
      if (res.ok) {
        const data = await res.json();
        const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (text) return { text: text.trim(), provider: 'gemini-2.0-flash' };
      }
    } catch {
      // gracefully fall back to deterministic response
    }
  }

  if (picks.length === 0) {
    return {
      text: `I checked Swiggy MCP nearby menus${parsed.budget ? ` under ₹${parsed.budget}` : ''} and couldn't find an exact match. Try raising your budget by ₹20–₹30 or switching diet filter to All.`,
      provider: 'campus-ranker-v2',
    };
  }

  const top = picks[0];
  const parts = [];
  if (parsed.groupIntent) {
    parts.push(`For a hostel group order, start a SquadCart to split delivery & unlock up to 12% off!`);
  }
  parts.push(
    `Best pick via Swiggy MCP is **${top.name}** from ${top.restaurantName} at **₹${top.pricing.totalPrice} TruePrice** (saves ₹${top.pricing.savings}, includes delivery & GST).`
  );
  if (picks.length > 1) {
    parts.push(
      `It packs ${top.portionGrams}g (${top.calories} kcal, ${top.proteinGrams}g protein) with ${top.aiScore}% match to your habits. I've ranked ${picks.length} verified options below.`
    );
  }
  return { text: parts.join(' '), provider: 'campus-ranker-v2' };
}
