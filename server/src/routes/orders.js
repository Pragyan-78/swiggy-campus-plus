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

// Multi-item cart checkout with live tracking payload
const checkoutSchema = z.object({
  items: z
    .array(
      z.object({
        itemSku: z.string().min(2),
        quantity: z.number().int().min(1).max(20),
      })
    )
    .min(1),
  couponCode: z.string().optional(),
  dropNote: z.string().max(120).optional(),
});

router.post(
  '/checkout',
  optionalAuth,
  validate(checkoutSchema),
  asyncHandler(async (req, res) => {
    const userId = resolveUserId(req);
    let subtotal = 0;
    let totalSaved = 0;
    const summaryItems = [];

    for (const line of req.body.items) {
      const item = await repo.getMenuItemBySku(line.itemSku);
      if (!item) continue;
      const rest = await repo.getRestaurantBySlug(item.restaurantSlug);
      const pricing = calculateTruePrice(item, rest, { quantity: line.quantity });
      subtotal += pricing.basePrice;
      totalSaved += pricing.savings;
      summaryItems.push({
        sku: item.sku,
        name: item.name,
        restaurantSlug: item.restaurantSlug,
        restaurantName: rest?.name || item.restaurantName,
        quantity: line.quantity,
        unitPrice: item.basePrice,
        diet: item.diet,
        cuisine: item.cuisine,
        imageUrl: item.imageUrl,
      });
    }

    if (summaryItems.length === 0) {
      return res.status(400).json({ error: 'No valid cart items found.' });
    }

    const deliveryFee = subtotal >= 199 ? 0 : 18;
    const packagingFee = 6;
    const platformFee = 4;
    const couponDiscount =
      req.body.couponCode === 'CAMPUS20'
        ? Math.min(40, Math.round(subtotal * 0.2))
        : req.body.couponCode === 'FIRST50'
        ? Math.min(50, Math.round(subtotal * 0.25))
        : Math.min(25, Math.round(subtotal * 0.12));
    const gst = Math.round(Math.max(0, subtotal - couponDiscount) * 0.05);
    const grandTotal = Math.max(1, subtotal - couponDiscount + deliveryFee + packagingFee + platformFee + gst);

    const mcp = await callMcpTool('update_food_cart', {
      itemSku: summaryItems[0].sku,
      quantity: summaryItems.reduce((s, i) => s + i.quantity, 0),
    }).catch(() => ({ id: 'rpc-cart-sim' }));

    const order = await repo.createOrder({
      userId,
      source: 'budget-finder',
      restaurantSlug: summaryItems[0].restaurantSlug,
      restaurantName: summaryItems[0].restaurantName,
      itemSku: summaryItems[0].sku,
      itemName:
        summaryItems.length > 1
          ? `${summaryItems[0].name} + ${summaryItems.length - 1} more`
          : summaryItems[0].name,
      diet: summaryItems[0].diet,
      cuisine: summaryItems[0].cuisine,
      quantity: summaryItems.reduce((s, i) => s + i.quantity, 0),
      basePrice: subtotal,
      totalPaid: grandTotal,
      savedAmount: Math.max(couponDiscount, totalSaved),
      status: 'preparing',
    });

    res.status(201).json({
      order,
      items: summaryItems,
      bill: { subtotal, couponDiscount, deliveryFee, packagingFee, platformFee, gst, grandTotal },
      tracking: {
        orderId: order._id,
        etaMin: 22,
        dropPoint: req.body.dropNote || req.user?.hostel || 'Aravali Hostel, Block C Gate',
        riderName: 'Rahul Kumar',
        riderRating: 4.9,
        vehicle: 'EV Campus Bike',
        otp: String(1000 + Math.floor(Math.random() * 8999)),
      },
      mcpRpcId: mcp.id,
    });
  })
);

export default router;
