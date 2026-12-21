import express from 'express';
import { repo } from '../services/repository.js';
import { calculateTruePrice } from '../services/pricingService.js';
import { callMcpTool } from '../services/swiggyMcp.js';
import { asyncHandler } from '../middleware/errorHandler.js';

const router = express.Router();

// GET /api/meals?budget=100&diet=veg&sort=value&vacation=false&q=biryani
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const budget = req.query.budget ? Number(req.query.budget) : null;
    const diet = req.query.diet || 'all';
    const sort = req.query.sort || 'value';
    const vacationOnly = req.query.vacation === 'true';
    const q = String(req.query.q || '').trim().toLowerCase();
    const includeCombos = req.query.includeCombos === 'true';

    // Log a real Swiggy MCP discovery call so the MCP inspector stays live
    await callMcpTool('find_budget_meals', { maxTruePrice: budget || 250, diet, sortBy: sort }).catch(() => {});

    const [restaurants, items] = await Promise.all([repo.getRestaurants(), repo.getMenuItems({ diet })]);
    const restMap = new Map(restaurants.map((r) => [r.slug, r]));

    let results = items
      .filter((i) => (includeCombos ? true : !i.isGroupCombo))
      .map((item) => {
        const rest = restMap.get(item.restaurantSlug);
        if (!rest) return null;
        if (vacationOnly && !rest.openInVacation) return null;
        if (q) {
          const hay = `${item.name} ${item.description} ${item.cuisine} ${rest.name} ${(item.tags || []).join(' ')}`.toLowerCase();
          if (!hay.includes(q)) return null;
        }
        const pricing = calculateTruePrice(item, rest);
        if (budget && pricing.totalPrice > budget) return null;
        return {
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
        };
      })
      .filter(Boolean);

    if (sort === 'cheapest') {
      results.sort((a, b) => a.pricing.totalPrice - b.pricing.totalPrice);
    } else if (sort === 'fastest') {
      results.sort((a, b) => a.restaurant.etaMin - b.restaurant.etaMin || a.pricing.totalPrice - b.pricing.totalPrice);
    } else if (sort === 'protein') {
      results.sort((a, b) => b.pricing.proteinPerRupee - a.pricing.proteinPerRupee);
    } else {
      results.sort((a, b) => b.pricing.valueScore - a.pricing.valueScore || a.pricing.totalPrice - b.pricing.totalPrice);
    }

    res.json({
      budget,
      diet,
      sort,
      vacationOnly,
      count: results.length,
      meals: results,
    });
  })
);

router.get(
  '/restaurants',
  asyncHandler(async (req, res) => {
    const vacationOnly = req.query.vacation === 'true';
    const restaurants = await repo.getRestaurants();
    res.json({
      restaurants: vacationOnly ? restaurants.filter((r) => r.openInVacation) : restaurants,
    });
  })
);

router.get(
  '/restaurants/:slug/menu',
  asyncHandler(async (req, res) => {
    const mcpResult = await callMcpTool('get_restaurant_menu', { restaurantSlug: req.params.slug });
    if (!mcpResult.result?.restaurant) {
      return res.status(404).json({ error: 'Restaurant not found' });
    }
    res.json({
      restaurant: mcpResult.result.restaurant,
      items: mcpResult.result.items,
      mcpRpcId: mcpResult.id,
    });
  })
);

export default router;
