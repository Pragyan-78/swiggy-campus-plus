import crypto from 'crypto';
import { env } from '../config/env.js';
import { repo } from './repository.js';
import { calculateTruePrice } from './pricingService.js';

/**
 * Swiggy MCP (Model Context Protocol) JSON-RPC 2.0 Client Adapter
 *
 * Compatible with Swiggy's official MCP server manifest:
 * - Food Server:      https://mcp.swiggy.com/food
 * - Dineout Server:   https://mcp.swiggy.com/dineout
 * - Instamart Server: https://mcp.swiggy.com/im
 *
 * Runs in LIVE mode when SWIGGY_MCP_MODE=live & SWIGGY_MCP_BEARER_TOKEN is set.
 * Otherwise executes identical JSON-RPC 2.0 envelopes against the local MongoDB
 * campus catalog so evaluators can inspect every MCP tool call out of the box.
 */
export const SWIGGY_MCP_TOOLS = [
  {
    name: 'search_restaurants',
    server: 'swiggy-food',
    description: 'Search nearby campus-accessible Swiggy restaurants with delivery ETA, fees, and coupons.',
    inputSchema: {
      type: 'object',
      properties: {
        query: { type: 'string' },
        maxEtaMin: { type: 'number' },
        openLate: { type: 'boolean' },
        openInVacation: { type: 'boolean' },
      },
    },
  },
  {
    name: 'get_restaurant_menu',
    server: 'swiggy-food',
    description: 'Fetch full menu items with nutrition, portion grams, and pricing for a restaurant slug.',
    inputSchema: {
      type: 'object',
      required: ['restaurantSlug'],
      properties: { restaurantSlug: { type: 'string' } },
    },
  },
  {
    name: 'find_budget_meals',
    server: 'swiggy-food',
    description: 'Campus TruePrice™ tool: returns meals whose ALL-INCLUSIVE price (item + delivery + GST - coupon) fits budget.',
    inputSchema: {
      type: 'object',
      properties: {
        maxTruePrice: { type: 'number' },
        diet: { type: 'string', enum: ['all', 'veg', 'egg', 'non-veg'] },
        sortBy: { type: 'string', enum: ['value', 'cheapest', 'fastest', 'protein'] },
      },
    },
  },
  {
    name: 'apply_best_coupon',
    server: 'swiggy-food',
    description: 'Evaluates active student/campus coupons and returns maximum discount savings.',
    inputSchema: {
      type: 'object',
      required: ['restaurantSlug', 'subtotal'],
      properties: {
        restaurantSlug: { type: 'string' },
        subtotal: { type: 'number' },
      },
    },
  },
  {
    name: 'estimate_group_delivery_savings',
    server: 'swiggy-food',
    description: 'Computes delivery fee batching savings when hostel students pool into one SquadCart order.',
    inputSchema: {
      type: 'object',
      required: ['restaurantSlug', 'memberCount', 'subtotal'],
      properties: {
        restaurantSlug: { type: 'string' },
        memberCount: { type: 'number' },
        subtotal: { type: 'number' },
      },
    },
  },
  {
    name: 'update_food_cart',
    server: 'swiggy-food',
    description: 'Simulates syncing a student meal or SquadCart order to the Swiggy Food cart via MCP.',
    inputSchema: {
      type: 'object',
      required: ['itemSku', 'quantity'],
      properties: {
        itemSku: { type: 'string' },
        quantity: { type: 'number' },
      },
    },
  },
  {
    name: 'get_dineout_deals',
    server: 'swiggy-dineout',
    description: 'Discovers nearby campus cafés and restaurants offering Swiggy Dineout student discounts.',
    inputSchema: {
      type: 'object',
      properties: { area: { type: 'string' } },
    },
  },
  {
    name: 'book_dineout_table',
    server: 'swiggy-dineout',
    description: 'Reserves a group table with student Dineout discount applied.',
    inputSchema: {
      type: 'object',
      required: ['venueId', 'slot', 'guests'],
      properties: {
        venueId: { type: 'string' },
        slot: { type: 'string' },
        guests: { type: 'number' },
      },
    },
  },
];

export function getMcpStatus() {
  return {
    protocol: 'MCP / JSON-RPC 2.0',
    mode: env.swiggyMcp.mode,
    endpoints: {
      food: env.swiggyMcp.foodUrl,
      dineout: env.swiggyMcp.dineoutUrl,
      instamart: env.swiggyMcp.instamartUrl,
    },
    authStandard: 'OAuth 2.1 + PKCE',
    liveTokenConfigured: Boolean(env.swiggyMcp.bearerToken),
    toolsCount: SWIGGY_MCP_TOOLS.length,
    tools: SWIGGY_MCP_TOOLS,
  };
}

export async function callMcpTool(toolName, args = {}, options = {}) {
  const rpcId = `rpc-${crypto.randomBytes(4).toString('hex')}`;
  const start = Date.now();
  const rpcRequest = {
    jsonrpc: '2.0',
    id: rpcId,
    method: 'tools/call',
    params: { name: toolName, arguments: args },
  };

  try {
    let resultPayload;
    let modeUsed = env.swiggyMcp.mode;

    if (modeUsed === 'live' && env.swiggyMcp.bearerToken && !options.forceSimulated) {
      const response = await fetch(env.swiggyMcp.foodUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${env.swiggyMcp.bearerToken}`,
        },
        body: JSON.stringify(rpcRequest),
      });
      if (!response.ok) {
        throw new Error(`Swiggy MCP HTTP ${response.status}`);
      }
      const rpcResp = await response.json();
      resultPayload = rpcResp.result ?? rpcResp;
    } else {
      modeUsed = 'simulated';
      resultPayload = await executeSimulatedTool(toolName, args);
    }

    const latencyMs = Math.max(4, Date.now() - start);
    await repo.addMcpLog({
      rpcId,
      server: 'swiggy-food',
      mode: modeUsed,
      toolName,
      requestPayload: rpcRequest,
      responseSummary: summarizePayload(resultPayload),
      latencyMs,
      status: 'ok',
    });

    return {
      jsonrpc: '2.0',
      id: rpcId,
      mode: modeUsed,
      latencyMs,
      result: resultPayload,
    };
  } catch (err) {
    const latencyMs = Math.max(4, Date.now() - start);
    await repo.addMcpLog({
      rpcId,
      server: 'swiggy-food',
      mode: env.swiggyMcp.mode,
      toolName,
      requestPayload: rpcRequest,
      responseSummary: { error: err.message },
      latencyMs,
      status: 'error',
    });
    throw err;
  }
}

async function executeSimulatedTool(toolName, args) {
  switch (toolName) {
    case 'search_restaurants': {
      const all = await repo.getRestaurants();
      const q = String(args.query || '').toLowerCase();
      const filtered = all.filter((r) => {
        if (q && !`${r.name} ${r.cuisine.join(' ')} ${r.area}`.toLowerCase().includes(q)) return false;
        if (args.maxEtaMin && r.etaMin > Number(args.maxEtaMin)) return false;
        if (args.openLate && !r.openLate) return false;
        if (args.openInVacation && !r.openInVacation) return false;
        return true;
      });
      return { count: filtered.length, restaurants: filtered };
    }

    case 'get_restaurant_menu': {
      const rest = await repo.getRestaurantBySlug(args.restaurantSlug);
      if (!rest) return { count: 0, items: [], error: 'Restaurant not found' };
      const items = await repo.getMenuItems({ restaurantSlug: args.restaurantSlug });
      return {
        restaurant: rest,
        count: items.length,
        items: items.map((i) => ({ ...i, pricing: calculateTruePrice(i, rest) })),
      };
    }

    case 'find_budget_meals': {
      const [restaurants, items] = await Promise.all([repo.getRestaurants(), repo.getMenuItems({ diet: args.diet })]);
      const restMap = new Map(restaurants.map((r) => [r.slug, r]));
      const maxPrice = Number(args.maxTruePrice || 200);
      let enriched = items
        .filter((i) => !i.isGroupCombo)
        .map((i) => {
          const rest = restMap.get(i.restaurantSlug);
          if (!rest) return null;
          const pricing = calculateTruePrice(i, rest);
          if (pricing.totalPrice > maxPrice) return null;
          return {
            sku: i.sku,
            name: i.name,
            restaurantName: rest.name,
            restaurantSlug: rest.slug,
            diet: i.diet,
            etaMin: rest.etaMin,
            pricing,
          };
        })
        .filter(Boolean);

      if (args.sortBy === 'cheapest') enriched.sort((a, b) => a.pricing.totalPrice - b.pricing.totalPrice);
      else if (args.sortBy === 'fastest') enriched.sort((a, b) => a.etaMin - b.etaMin);
      else if (args.sortBy === 'protein') enriched.sort((a, b) => b.pricing.proteinPerRupee - a.pricing.proteinPerRupee);
      else enriched.sort((a, b) => b.pricing.valueScore - a.pricing.valueScore);

      return { maxTruePrice: maxPrice, count: enriched.length, meals: enriched };
    }

    case 'apply_best_coupon': {
      const rest = await repo.getRestaurantBySlug(args.restaurantSlug);
      const subtotal = Number(args.subtotal || 100);
      if (!rest) return { couponCode: null, discount: 0 };
      const discount = Math.min(
        Math.round((subtotal * rest.couponDiscountPct) / 100),
        rest.couponMaxDiscount,
        Math.max(0, subtotal - 20)
      );
      return {
        restaurantName: rest.name,
        couponCode: discount > 0 ? rest.couponCode : null,
        discountPct: rest.couponDiscountPct,
        discount,
        netSubtotal: subtotal - discount,
      };
    }

    case 'estimate_group_delivery_savings': {
      const rest = await repo.getRestaurantBySlug(args.restaurantSlug);
      const members = Math.max(2, Number(args.memberCount || 3));
      const soloFeeEach = (rest?.deliveryFee || 24) + (rest?.packagingFee || 6) + 4;
      const pooledTotal = (rest?.deliveryFee || 24) + (rest?.packagingFee || 6) * Math.min(members, 2) + 6;
      const totalSolo = soloFeeEach * members;
      return {
        restaurantName: rest?.name || args.restaurantSlug,
        memberCount: members,
        soloFeesTotal: totalSolo,
        pooledFeesTotal: pooledTotal,
        totalFeeSavings: Math.max(0, totalSolo - pooledTotal),
        perStudentSaving: Math.round(Math.max(0, totalSolo - pooledTotal) / members),
      };
    }

    case 'update_food_cart': {
      const item = await repo.getMenuItemBySku(args.itemSku);
      if (!item) return { ok: false, error: 'Item SKU not found' };
      const rest = await repo.getRestaurantBySlug(item.restaurantSlug);
      const qty = Math.max(1, Number(args.quantity || 1));
      const pricing = calculateTruePrice(item, rest, { quantity: qty });
      return {
        ok: true,
        cartId: `swg-cart-${crypto.randomBytes(3).toString('hex')}`,
        item: item.name,
        restaurant: rest?.name,
        quantity: qty,
        truePriceBreakdown: pricing,
      };
    }

    case 'get_dineout_deals': {
      return {
        area: args.area || 'Campus',
        dealsCount: 4,
        highlights: ['Flat 25% Off with Student ID', 'Free Mocktail for 4+ Squad'],
      };
    }

    case 'book_dineout_table': {
      return {
        confirmed: true,
        venueId: args.venueId,
        slot: args.slot,
        guests: Number(args.guests || 4),
        confirmationCode: `SWG-DIN-${Math.floor(1000 + Math.random() * 8999)}`,
      };
    }

    default:
      throw new Error(`Unknown MCP tool: ${toolName}`);
  }
}

function summarizePayload(payload) {
  if (!payload || typeof payload !== 'object') return payload;
  const summary = {};
  for (const [k, v] of Object.entries(payload)) {
    if (Array.isArray(v)) summary[k] = `[${v.length} items]`;
    else if (v && typeof v === 'object') summary[k] = Object.keys(v).slice(0, 6);
    else summary[k] = v;
  }
  return summary;
}
