import crypto from 'crypto';
import { getDbState } from '../config/db.js';
import { User } from '../models/User.js';
import { Restaurant } from '../models/Restaurant.js';
import { MenuItem } from '../models/MenuItem.js';
import { GroupOrder } from '../models/GroupOrder.js';
import { Subscription } from '../models/Subscription.js';
import { Order } from '../models/Order.js';
import { McpLog } from '../models/McpLog.js';
import {
  SEED_RESTAURANTS,
  SEED_MENU_ITEMS,
  DEMO_USER,
  createInitialOrders,
  createInitialGroupOrders,
  createInitialSubscription,
} from '../data/seedData.js';

// In-memory store (mirrors MongoDB collections when MONGO_URI is not running)
const mem = {
  users: [],
  restaurants: [],
  menuItems: [],
  groupOrders: [],
  subscriptions: [],
  orders: [],
  mcpLogs: [],
  initialized: false,
};

const isMongo = () => getDbState().mode === 'mongodb' && getDbState().connected;
const clone = (v) => JSON.parse(JSON.stringify(v));
const genId = (prefix) => `${prefix}-${crypto.randomBytes(6).toString('hex')}`;

export async function initializeDataStore() {
  if (isMongo()) {
    const restCount = await Restaurant.countDocuments();
    if (restCount === 0) {
      await Restaurant.insertMany(SEED_RESTAURANTS);
      console.log(`[Seed] Inserted ${SEED_RESTAURANTS.length} restaurants into MongoDB`);
    }
    const menuCount = await MenuItem.countDocuments();
    if (menuCount === 0) {
      await MenuItem.insertMany(SEED_MENU_ITEMS);
      console.log(`[Seed] Inserted ${SEED_MENU_ITEMS.length} menu items into MongoDB`);
    }
    const existingDemo = await User.findOne({ email: DEMO_USER.email });
    let demoUser = existingDemo;
    if (!demoUser) {
      const { _id, ...rest } = DEMO_USER;
      demoUser = await User.create(rest);
    }
    const demoId = String(demoUser._id);
    if ((await Order.countDocuments({ userId: demoId })) === 0) {
      await Order.insertMany(createInitialOrders(demoId).map(({ _id, ...o }) => o));
    }
    if ((await GroupOrder.countDocuments()) === 0) {
      await GroupOrder.insertMany(
        createInitialGroupOrders().map(({ _id, items, ...g }) => ({
          ...g,
          hostUserId: g.hostUserId === DEMO_USER._id ? demoId : g.hostUserId,
          members: g.members.map((m) => ({
            ...m,
            userId: m.userId === DEMO_USER._id ? demoId : m.userId,
          })),
          items: items.map(({ _id: __, ...it }) => ({
            ...it,
            addedById: it.addedById === DEMO_USER._id ? demoId : it.addedById,
          })),
        }))
      );
    }
    if ((await Subscription.countDocuments({ userId: demoId })) === 0) {
      const { _id, pauseHistory, redemptions, ...sub } = createInitialSubscription(demoId);
      await Subscription.create({
        ...sub,
        pauseHistory: pauseHistory.map(({ _id: __, ...p }) => p),
        redemptions: redemptions.map(({ _id: __, ...r }) => r),
      });
    }
    return;
  }

  if (!mem.initialized) {
    mem.restaurants = clone(SEED_RESTAURANTS);
    mem.menuItems = clone(SEED_MENU_ITEMS);
    mem.users = [clone(DEMO_USER)];
    mem.orders = clone(createInitialOrders(DEMO_USER._id));
    mem.groupOrders = clone(createInitialGroupOrders());
    mem.subscriptions = [clone(createInitialSubscription(DEMO_USER._id))];
    mem.mcpLogs = [];
    mem.initialized = true;
    console.log(
      `[Seed] In-memory store ready: ${mem.restaurants.length} restaurants, ${mem.menuItems.length} meals, ${mem.groupOrders.length} active group orders.`
    );
  }
}

export const repo = {
  // Users
  async findUserById(id) {
    if (isMongo()) {
      try {
        const doc = await User.findById(id).lean();
        return doc ? { ...doc, _id: String(doc._id) } : null;
      } catch {
        return null;
      }
    }
    const found = mem.users.find((u) => String(u._id) === String(id));
    return found ? clone(found) : null;
  },

  async findUserByEmail(email) {
    const normalized = String(email).toLowerCase().trim();
    if (isMongo()) {
      const doc = await User.findOne({ email: normalized }).lean();
      return doc ? { ...doc, _id: String(doc._id) } : null;
    }
    const found = mem.users.find((u) => u.email.toLowerCase() === normalized);
    return found ? clone(found) : null;
  },

  async upsertOAuthUser(profile) {
    const email = String(profile.email).toLowerCase().trim();
    if (isMongo()) {
      let doc = await User.findOne({ email });
      if (!doc) {
        doc = await User.create({
          name: profile.name,
          email,
          avatar: profile.avatar || profile.name.slice(0, 2).toUpperCase(),
          provider: profile.provider,
          providerId: profile.providerId || '',
          swiggyLinked: profile.provider === 'swiggy-oauth',
        });
      } else {
        doc.name = profile.name || doc.name;
        if (profile.avatar) doc.avatar = profile.avatar;
        if (profile.provider === 'swiggy-oauth') doc.swiggyLinked = true;
        await doc.save();
      }
      const obj = doc.toObject();
      return { ...obj, _id: String(obj._id) };
    }

    let user = mem.users.find((u) => u.email.toLowerCase() === email);
    if (!user) {
      user = {
        _id: genId('usr'),
        name: profile.name,
        email,
        avatar: profile.avatar || profile.name.slice(0, 2).toUpperCase(),
        provider: profile.provider || 'demo',
        providerId: profile.providerId || genId('pid'),
        campus: 'IIT Delhi — Hostel Zone',
        hostel: 'Aravali Hostel, Block C',
        room: '212',
        role: 'student',
        preferences: {
          diet: 'veg',
          dailyBudget: 120,
          highProtein: false,
          spiceLevel: 'medium',
          favoriteCuisines: ['North Indian', 'South Indian'],
          allergies: [],
        },
        swiggyLinked: profile.provider === 'swiggy-oauth',
        totalSavings: 0,
        createdAt: new Date().toISOString(),
      };
      mem.users.push(user);
      // Give new users a couple starter orders so AI feels alive immediately
      mem.orders.push(...clone(createInitialOrders(user._id).slice(0, 2).map((o, i) => ({ ...o, _id: genId(`ord-${i}`) }))));
    } else {
      if (profile.provider === 'swiggy-oauth') user.swiggyLinked = true;
    }
    return clone(user);
  },

  async updateUser(id, patch) {
    if (isMongo()) {
      const doc = await User.findByIdAndUpdate(id, { $set: patch }, { new: true }).lean();
      return doc ? { ...doc, _id: String(doc._id) } : null;
    }
    const idx = mem.users.findIndex((u) => String(u._id) === String(id));
    if (idx === -1) return null;
    if (patch.preferences) {
      mem.users[idx].preferences = { ...mem.users[idx].preferences, ...patch.preferences };
      const { preferences, ...rest } = patch;
      Object.assign(mem.users[idx], rest);
    } else {
      Object.assign(mem.users[idx], patch);
    }
    return clone(mem.users[idx]);
  },

  // Restaurants & Menu
  async getRestaurants() {
    if (isMongo()) return (await Restaurant.find().lean()).map((r) => ({ ...r, _id: String(r._id) }));
    return clone(mem.restaurants);
  },

  async getRestaurantBySlug(slug) {
    if (isMongo()) {
      const doc = await Restaurant.findOne({ slug }).lean();
      return doc ? { ...doc, _id: String(doc._id) } : null;
    }
    const found = mem.restaurants.find((r) => r.slug === slug);
    return found ? clone(found) : null;
  },

  async getMenuItems(filter = {}) {
    if (isMongo()) {
      const query = {};
      if (filter.restaurantSlug) query.restaurantSlug = filter.restaurantSlug;
      if (filter.diet && filter.diet !== 'all') query.diet = filter.diet;
      if (filter.subscriptionOnly) query.isSubscriptionEligible = true;
      const docs = await MenuItem.find(query).lean();
      return docs.map((d) => ({ ...d, _id: String(d._id) }));
    }
    return clone(
      mem.menuItems.filter((item) => {
        if (filter.restaurantSlug && item.restaurantSlug !== filter.restaurantSlug) return false;
        if (filter.diet && filter.diet !== 'all' && item.diet !== filter.diet) return false;
        if (filter.subscriptionOnly && !item.isSubscriptionEligible) return false;
        return true;
      })
    );
  },

  async getMenuItemBySku(sku) {
    if (isMongo()) {
      const doc = await MenuItem.findOne({ sku }).lean();
      return doc ? { ...doc, _id: String(doc._id) } : null;
    }
    const found = mem.menuItems.find((i) => i.sku === sku);
    return found ? clone(found) : null;
  },

  // Orders
  async getOrdersByUser(userId) {
    if (isMongo()) {
      const docs = await Order.find({ userId: String(userId) }).sort({ orderedAt: -1 }).lean();
      return docs.map((d) => ({ ...d, _id: String(d._id) }));
    }
    return clone(
      mem.orders
        .filter((o) => String(o.userId) === String(userId))
        .sort((a, b) => new Date(b.orderedAt) - new Date(a.orderedAt))
    );
  },

  async createOrder(orderData) {
    if (isMongo()) {
      const doc = await Order.create(orderData);
      const obj = doc.toObject();
      return { ...obj, _id: String(obj._id) };
    }
    const entry = { _id: genId('ord'), ...orderData, orderedAt: orderData.orderedAt || new Date().toISOString() };
    mem.orders.unshift(entry);
    return clone(entry);
  },

  // Group Orders
  async getGroupOrders() {
    if (isMongo()) {
      const docs = await GroupOrder.find().sort({ createdAt: -1 }).lean();
      return docs.map((d) => ({ ...d, _id: String(d._id) }));
    }
    return clone(mem.groupOrders);
  },

  async getGroupOrderByCode(code) {
    const normalized = String(code).toUpperCase().trim();
    if (isMongo()) {
      const doc = await GroupOrder.findOne({ code: normalized }).lean();
      return doc ? { ...doc, _id: String(doc._id) } : null;
    }
    const found = mem.groupOrders.find((g) => g.code.toUpperCase() === normalized);
    return found ? clone(found) : null;
  },

  async createGroupOrder(data) {
    if (isMongo()) {
      const doc = await GroupOrder.create(data);
      const obj = doc.toObject();
      return { ...obj, _id: String(obj._id) };
    }
    const entry = {
      _id: genId('grp'),
      ...data,
      items: (data.items || []).map((it) => ({ _id: genId('gi'), ...it })),
      createdAt: new Date().toISOString(),
    };
    mem.groupOrders.unshift(entry);
    return clone(entry);
  },

  async saveGroupOrder(code, updated) {
    const normalized = String(code).toUpperCase().trim();
    if (isMongo()) {
      const { _id, ...rest } = updated;
      const doc = await GroupOrder.findOneAndUpdate({ code: normalized }, { $set: rest }, { new: true }).lean();
      return doc ? { ...doc, _id: String(doc._id) } : null;
    }
    const idx = mem.groupOrders.findIndex((g) => g.code.toUpperCase() === normalized);
    if (idx === -1) return null;
    updated.items = (updated.items || []).map((it) => (it._id ? it : { _id: genId('gi'), ...it }));
    mem.groupOrders[idx] = clone(updated);
    return clone(mem.groupOrders[idx]);
  },

  // Subscriptions
  async getSubscriptionByUser(userId) {
    if (isMongo()) {
      const doc = await Subscription.findOne({ userId: String(userId) }).sort({ createdAt: -1 }).lean();
      return doc ? { ...doc, _id: String(doc._id) } : null;
    }
    const found = mem.subscriptions.find((s) => String(s.userId) === String(userId));
    return found ? clone(found) : null;
  },

  async upsertSubscription(userId, data) {
    if (isMongo()) {
      const { _id, ...rest } = data;
      let doc = await Subscription.findOne({ userId: String(userId) });
      if (!doc) {
        doc = await Subscription.create({ ...rest, userId: String(userId) });
      } else {
        Object.assign(doc, rest);
        await doc.save();
      }
      const obj = doc.toObject();
      return { ...obj, _id: String(obj._id) };
    }
    const idx = mem.subscriptions.findIndex((s) => String(s.userId) === String(userId));
    if (idx === -1) {
      const entry = { _id: genId('sub'), ...data, userId: String(userId) };
      mem.subscriptions.unshift(entry);
      return clone(entry);
    }
    mem.subscriptions[idx] = clone({ ...mem.subscriptions[idx], ...data, userId: String(userId) });
    return clone(mem.subscriptions[idx]);
  },

  // MCP Logs
  async addMcpLog(log) {
    if (isMongo()) {
      const doc = await McpLog.create(log);
      const obj = doc.toObject();
      return { ...obj, _id: String(obj._id) };
    }
    const entry = { _id: genId('mcp'), ...log, calledAt: new Date().toISOString() };
    mem.mcpLogs.unshift(entry);
    if (mem.mcpLogs.length > 80) mem.mcpLogs.pop();
    return clone(entry);
  },

  async getMcpLogs(limit = 30) {
    if (isMongo()) {
      const docs = await McpLog.find().sort({ calledAt: -1 }).limit(limit).lean();
      return docs.map((d) => ({ ...d, _id: String(d._id) }));
    }
    return clone(mem.mcpLogs.slice(0, limit));
  },
};
