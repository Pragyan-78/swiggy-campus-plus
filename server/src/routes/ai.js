import express from 'express';
import { z } from 'zod';
import { repo } from '../services/repository.js';
import { rankMealsForStudent, parseCravingPrompt, generateAiAssistantReply } from '../services/aiRecommender.js';
import { callMcpTool } from '../services/swiggyMcp.js';
import { optionalAuth } from '../middleware/auth.js';
import { asyncHandler, validate } from '../middleware/errorHandler.js';

const router = express.Router();

// GET /api/ai/recommendations?budget=120&diet=veg&highProtein=false&vacation=false
router.get(
  '/recommendations',
  optionalAuth,
  asyncHandler(async (req, res) => {
    const [items, restaurants, orders] = await Promise.all([
      repo.getMenuItems(),
      repo.getRestaurants(),
      req.user ? repo.getOrdersByUser(req.user._id) : Promise.resolve([]),
    ]);

    const ranked = rankMealsForStudent({
      items,
      restaurants,
      user: req.user,
      orders,
      budget: req.query.budget ? Number(req.query.budget) : undefined,
      diet: req.query.diet || undefined,
      highProteinOnly: req.query.highProtein === 'true',
      mealWindowOverride: req.query.mealWindow || undefined,
      vacationMode: req.query.vacation === 'true',
    });

    res.json({
      personalized: Boolean(req.user),
      mealWindow: ranked.mealWindow,
      avgPastSpend: ranked.avgPastSpend,
      targetBudget: ranked.targetBudget,
      count: ranked.results.length,
      recommendations: ranked.results.slice(0, 6),
    });
  })
);

const chatSchema = z.object({
  prompt: z.string().min(2).max(300),
});

// POST /api/ai/chat — Natural language craving assistant wired to Swiggy MCP tools
router.post(
  '/chat',
  optionalAuth,
  validate(chatSchema),
  asyncHandler(async (req, res) => {
    const { prompt } = req.body;
    const parsed = parseCravingPrompt(prompt);

    // Invoke Swiggy MCP tool chain so the live MCP inspector displays the calls
    const mcpCalls = [];
    const budgetRes = await callMcpTool('find_budget_meals', {
      maxTruePrice: parsed.budget || 220,
      diet: parsed.diet,
      sortBy: parsed.highProtein ? 'protein' : parsed.cheapIntent ? 'cheapest' : 'value',
    });
    mcpCalls.push({ tool: 'find_budget_meals', rpcId: budgetRes.id, latencyMs: budgetRes.latencyMs });

    const [items, restaurants, orders] = await Promise.all([
      repo.getMenuItems(),
      repo.getRestaurants(),
      req.user ? repo.getOrdersByUser(req.user._id) : Promise.resolve([]),
    ]);

    const ranked = rankMealsForStudent({
      items,
      restaurants,
      user: req.user,
      orders,
      budget: parsed.budget || undefined,
      diet: parsed.diet !== 'all' ? parsed.diet : undefined,
      highProteinOnly: parsed.highProtein,
      mealWindowOverride: parsed.mealWindow || undefined,
      query: parsed.keyword,
    });

    if (ranked.results.length > 0) {
      const top = ranked.results[0];
      const couponRes = await callMcpTool('apply_best_coupon', {
        restaurantSlug: top.restaurantSlug,
        subtotal: top.basePrice,
      });
      mcpCalls.push({ tool: 'apply_best_coupon', rpcId: couponRes.id, latencyMs: couponRes.latencyMs });
    }

    if (parsed.groupIntent && ranked.results.length > 0) {
      const savRes = await callMcpTool('estimate_group_delivery_savings', {
        restaurantSlug: ranked.results[0].restaurantSlug,
        memberCount: 3,
        subtotal: ranked.results[0].basePrice * 3,
      });
      mcpCalls.push({ tool: 'estimate_group_delivery_savings', rpcId: savRes.id, latencyMs: savRes.latencyMs });
    }

    const reply = await generateAiAssistantReply({
      prompt,
      parsed,
      picks: ranked.results,
      user: req.user,
    });

    res.json({
      prompt,
      parsedIntent: parsed,
      reply: reply.text,
      provider: reply.provider,
      mcpCalls,
      recommendations: ranked.results.slice(0, 4),
    });
  })
);

export default router;
