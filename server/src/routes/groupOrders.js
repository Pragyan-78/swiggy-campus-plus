import express from 'express';
import crypto from 'crypto';
import { z } from 'zod';
import { repo } from '../services/repository.js';
import { computeGroupBillSplit } from '../services/groupOrderService.js';
import { callMcpTool } from '../services/swiggyMcp.js';
import { emitGroupUpdate } from '../sockets/groupSocket.js';
import { optionalAuth } from '../middleware/auth.js';
import { asyncHandler, validate } from '../middleware/errorHandler.js';

const router = express.Router();

function enrich(group) {
  return {
    ...group,
    split: computeGroupBillSplit(group),
  };
}

function getActor(req) {
  if (req.user) {
    return {
      userId: String(req.user._id),
      name: req.user.name,
      avatar: req.user.avatar || req.user.name.slice(0, 2).toUpperCase(),
      room: req.user.room || '204',
    };
  }
  const guestName = req.body?.guestName || req.headers['x-guest-name'] || 'Hostel Guest';
  const guestId = req.body?.guestId || `guest-${crypto.createHash('md5').update(guestName).digest('hex').slice(0, 6)}`;
  return {
    userId: guestId,
    name: guestName,
    avatar: guestName.slice(0, 2).toUpperCase(),
    room: req.body?.room || '209',
  };
}

// List active hostel group orders
router.get(
  '/',
  asyncHandler(async (_req, res) => {
    const groups = await repo.getGroupOrders();
    res.json({ groupOrders: groups.map(enrich) });
  })
);

// Fetch single group order by invite code
router.get(
  '/:code',
  asyncHandler(async (req, res) => {
    const group = await repo.getGroupOrderByCode(req.params.code);
    if (!group) return res.status(404).json({ error: 'Group order room not found.' });
    res.json({ groupOrder: enrich(group) });
  })
);

const createSchema = z.object({
  title: z.string().min(3).max(80),
  hostelName: z.string().min(2).max(80),
  dropPoint: z.string().min(2).max(80).default('Main Hostel Gate'),
  restaurantSlug: z.string().min(2),
  lockMinutes: z.number().min(5).max(180).default(25),
  guestName: z.string().optional(),
  room: z.string().optional(),
});

router.post(
  '/',
  optionalAuth,
  validate(createSchema),
  asyncHandler(async (req, res) => {
    const rest = await repo.getRestaurantBySlug(req.body.restaurantSlug);
    if (!rest) return res.status(404).json({ error: 'Selected restaurant not found.' });
    const actor = getActor(req);
    const code = `${rest.slug.slice(0, 3).toUpperCase()}${Math.floor(100 + Math.random() * 899)}`;

    const created = await repo.createGroupOrder({
      code,
      title: req.body.title,
      hostelName: req.body.hostelName,
      dropPoint: req.body.dropPoint,
      restaurantSlug: rest.slug,
      restaurantName: rest.name,
      hostUserId: actor.userId,
      status: 'open',
      lockAt: new Date(Date.now() + req.body.lockMinutes * 60 * 1000).toISOString(),
      deliveryFeeSolo: rest.deliveryFee,
      packagingFeeTotal: Math.max(10, rest.packagingFee * 2),
      platformFee: 6,
      groupDiscountPct: 12,
      members: [
        {
          userId: actor.userId,
          name: actor.name,
          avatar: actor.avatar,
          room: actor.room,
          isHost: true,
          paymentStatus: 'pending',
          joinedAt: new Date().toISOString(),
        },
      ],
      items: [],
    });

    await callMcpTool('estimate_group_delivery_savings', {
      restaurantSlug: rest.slug,
      memberCount: 3,
      subtotal: 300,
    }).catch(() => {});

    const payload = enrich(created);
    emitGroupUpdate(code, payload);
    res.status(201).json({ groupOrder: payload });
  })
);

// Join via invite code / QR link (also supports "Add Simulated Friend" for live demo!)
const joinSchema = z.object({
  memberName: z.string().min(2).max(50).optional(),
  room: z.string().max(20).optional(),
  addRandomItem: z.boolean().optional(),
});

router.post(
  '/:code/join',
  optionalAuth,
  validate(joinSchema),
  asyncHandler(async (req, res) => {
    const group = await repo.getGroupOrderByCode(req.params.code);
    if (!group) return res.status(404).json({ error: 'Group order room not found.' });

    const isFriendSim = Boolean(req.body.memberName);
    const actor = isFriendSim
      ? {
          userId: `friend-${crypto.randomBytes(3).toString('hex')}`,
          name: req.body.memberName,
          avatar: req.body.memberName
            .split(' ')
            .map((w) => w[0])
            .join('')
            .slice(0, 2)
            .toUpperCase(),
          room: req.body.room || `C-${200 + Math.floor(Math.random() * 40)}`,
        }
      : getActor(req);

    if (!group.members.some((m) => String(m.userId) === String(actor.userId))) {
      group.members.push({
        userId: actor.userId,
        name: actor.name,
        avatar: actor.avatar,
        room: actor.room,
        isHost: false,
        paymentStatus: 'pending',
        joinedAt: new Date().toISOString(),
      });
    }

    if (req.body.addRandomItem) {
      const menu = await repo.getMenuItems({ restaurantSlug: group.restaurantSlug });
      if (menu.length > 0) {
        const pick = menu[Math.floor(Math.random() * menu.length)];
        group.items.push({
          itemSku: pick.sku,
          name: pick.name,
          diet: pick.diet,
          unitPrice: pick.basePrice,
          quantity: 1,
          addedById: actor.userId,
          addedByName: actor.name,
        });
      }
    }

    const saved = await repo.saveGroupOrder(req.params.code, group);
    const payload = enrich(saved);
    emitGroupUpdate(req.params.code, payload);
    res.json({ groupOrder: payload, joinedMember: actor });
  })
);

// Add item to group cart
const addItemSchema = z.object({
  itemSku: z.string().min(2),
  quantity: z.number().int().min(1).max(10).default(1),
  memberId: z.string().optional(),
  memberName: z.string().optional(),
});

router.post(
  '/:code/items',
  optionalAuth,
  validate(addItemSchema),
  asyncHandler(async (req, res) => {
    const group = await repo.getGroupOrderByCode(req.params.code);
    if (!group) return res.status(404).json({ error: 'Group order room not found.' });
    if (group.status !== 'open') return res.status(400).json({ error: 'This group order is already locked or placed.' });

    const item = await repo.getMenuItemBySku(req.body.itemSku);
    if (!item) return res.status(404).json({ error: 'Menu item not found.' });

    let actor = getActor(req);
    if (req.body.memberId) {
      const member = group.members.find((m) => String(m.userId) === String(req.body.memberId));
      if (member) actor = { userId: member.userId, name: member.name, avatar: member.avatar, room: member.room };
    } else if (req.body.memberName) {
      actor.name = req.body.memberName;
    }

    if (!group.members.some((m) => String(m.userId) === String(actor.userId))) {
      group.members.push({
        userId: actor.userId,
        name: actor.name,
        avatar: actor.avatar,
        room: actor.room,
        isHost: false,
        paymentStatus: 'pending',
        joinedAt: new Date().toISOString(),
      });
    }

    group.items.push({
      itemSku: item.sku,
      name: item.name,
      diet: item.diet,
      unitPrice: item.basePrice,
      quantity: req.body.quantity,
      addedById: actor.userId,
      addedByName: actor.name,
    });

    const saved = await repo.saveGroupOrder(req.params.code, group);
    await callMcpTool('update_food_cart', { itemSku: item.sku, quantity: req.body.quantity }).catch(() => {});

    const payload = enrich(saved);
    emitGroupUpdate(req.params.code, payload);
    res.json({ groupOrder: payload });
  })
);

// Remove item
router.delete(
  '/:code/items/:itemId',
  optionalAuth,
  asyncHandler(async (req, res) => {
    const group = await repo.getGroupOrderByCode(req.params.code);
    if (!group) return res.status(404).json({ error: 'Group order room not found.' });
    group.items = group.items.filter((i) => String(i._id) !== String(req.params.itemId));
    const saved = await repo.saveGroupOrder(req.params.code, group);
    const payload = enrich(saved);
    emitGroupUpdate(req.params.code, payload);
    res.json({ groupOrder: payload });
  })
);

// Toggle UPI split payment settlement for a member
router.post(
  '/:code/settle',
  optionalAuth,
  asyncHandler(async (req, res) => {
    const group = await repo.getGroupOrderByCode(req.params.code);
    if (!group) return res.status(404).json({ error: 'Group order room not found.' });
    const targetId = req.body?.memberId || getActor(req).userId;
    const member = group.members.find((m) => String(m.userId) === String(targetId));
    if (!member) return res.status(404).json({ error: 'Member not found in group.' });
    member.paymentStatus = member.paymentStatus === 'paid' ? 'pending' : 'paid';
    member.paidAt = member.paymentStatus === 'paid' ? new Date().toISOString() : null;
    const saved = await repo.saveGroupOrder(req.params.code, group);
    const payload = enrich(saved);
    emitGroupUpdate(req.params.code, payload);
    res.json({ groupOrder: payload });
  })
);

// Progress status: open -> locked -> ordered -> delivered
const statusSchema = z.object({
  status: z.enum(['open', 'locked', 'ordered', 'delivered']),
});

router.post(
  '/:code/status',
  optionalAuth,
  validate(statusSchema),
  asyncHandler(async (req, res) => {
    const group = await repo.getGroupOrderByCode(req.params.code);
    if (!group) return res.status(404).json({ error: 'Group order room not found.' });
    group.status = req.body.status;
    const saved = await repo.saveGroupOrder(req.params.code, group);
    const payload = enrich(saved);

    if (req.body.status === 'ordered' && req.user) {
      await repo.createOrder({
        userId: String(req.user._id),
        source: 'group-order',
        restaurantSlug: group.restaurantSlug,
        restaurantName: group.restaurantName,
        itemSku: group.items[0]?.itemSku || 'group-pool',
        itemName: `${group.title} (${group.members.length} friends)`,
        diet: 'veg',
        cuisine: 'Group Pool',
        quantity: group.items.length,
        basePrice: payload.split.itemsSubtotal,
        totalPaid: payload.split.grandTotal,
        savedAmount: payload.split.totalSavings,
        status: 'preparing',
      });
    }

    emitGroupUpdate(req.params.code, payload);
    res.json({ groupOrder: payload });
  })
);

export default router;
