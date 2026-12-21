import express from 'express';
import { z } from 'zod';
import { repo } from '../services/repository.js';
import { calculateTruePrice } from '../services/pricingService.js';
import { callMcpTool } from '../services/swiggyMcp.js';
import { DEMO_USER } from '../data/seedData.js';
import { optionalAuth } from '../middleware/auth.js';
import { asyncHandler, validate } from '../middleware/errorHandler.js';

const router = express.Router();

function resolveUserId(req) {
  return req.user ? String(req.user._id) : DEMO_USER._id;
}

router.get(
  '/',
  optionalAuth,
  asyncHandler(async (req, res) => {
    const orders = await repo.getOrdersByUser(resolveUserId(req));
    const totalSpent = orders.reduce((s, o) => s + (o.totalPaid || 0), 0);
    const totalSaved = orders.reduce((s, o) => s + (o.savedAmount || 0), 0);
    const avgOrder = orders.length ? Math.round(totalSpent / orders.length) : 0;

    res.json({
      stats: {
        orderCount: orders.length,
        totalSpent,
        totalSaved,
        avgOrder,
      },
      orders,
    });
  })
);

const createOrderSchema = z.object({
  itemSku: z.string().min(2),
  quantity: z.number().int().min(1).max(10).default(1),
  source: z.enum(['budget-finder', 'ai-pick', 'group-order', 'messpass']).default('budget-finder'),
});

router.post(
  '/',
  optionalAuth,
  validate(createOrderSchema),
  asyncHandler(async (req, res) => {
    const item = await repo.getMenuItemBySku(req.body.itemSku);
    if (!item) return res.status(404).json({ error: 'Meal not found.' });
    const rest = await repo.getRestaurantBySlug(item.restaurantSlug);
    const pricing = calculateTruePrice(item, rest, { quantity: req.body.quantity });

    // Dispatch order cart sync through Swiggy MCP adapter
    const mcp = await callMcpTool('update_food_cart', { itemSku: item.sku, quantity: req.body.quantity });

    const order = await repo.createOrder({
      userId: resolveUserId(req),
      source: req.body.source,
      restaurantSlug: item.restaurantSlug,
      restaurantName: rest?.name || item.restaurantName,
      itemSku: item.sku,
      itemName: item.name,
      diet: item.diet,
      cuisine: item.cuisine,
      quantity: req.body.quantity,
      basePrice: pricing.basePrice,
      totalPaid: pricing.totalPrice,
      savedAmount: pricing.savings,
      status: 'preparing',
    });

    res.status(201).json({ order, pricing, mcpRpcId: mcp.id });
  })
);

export default router;
