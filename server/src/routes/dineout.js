import express from 'express';
import { z } from 'zod';
import crypto from 'crypto';
import { SEED_DINEOUT_VENUES, SEED_REWARDS } from '../data/campusExtras.js';
import { callMcpTool } from '../services/swiggyMcp.js';
import { asyncHandler, validate } from '../middleware/errorHandler.js';

const router = express.Router();
const bookings = [];

router.get(
  '/venues',
  asyncHandler(async (_req, res) => {
    await callMcpTool('get_dineout_deals', { area: 'Campus' }).catch(() => {});
    res.json({ venues: SEED_DINEOUT_VENUES, bookings: bookings.slice(0, 5) });
  })
);

const bookSchema = z.object({
  venueId: z.string(),
  slot: z.string(),
  guests: z.number().int().min(1).max(16).default(4),
  studentIdCode: z.string().optional(),
});

router.post(
  '/book',
  validate(bookSchema),
  asyncHandler(async (req, res) => {
    const venue = SEED_DINEOUT_VENUES.find((v) => v.id === req.body.venueId);
    if (!venue) return res.status(404).json({ error: 'Dineout venue not found.' });

    const mcp = await callMcpTool('book_dineout_table', {
      venueId: venue.id,
      slot: req.body.slot,
      guests: req.body.guests,
    }).catch(() => ({ id: 'rpc-dineout-sim' }));

    const booking = {
      id: `DIN-${crypto.randomBytes(2).toString('hex').toUpperCase()}`,
      venueId: venue.id,
      venueName: venue.name,
      slot: req.body.slot,
      guests: req.body.guests,
      dealApplied: venue.studentDeal,
      dineCashEarned: venue.dineCashBonus,
      mcpRpcId: mcp.id,
      bookedAt: new Date().toISOString(),
    };
    bookings.unshift(booking);
    SEED_REWARDS.dineCashBalance += Math.round(venue.dineCashBonus * 0.2);

    res.status(201).json({ booking, dineCashBalance: SEED_REWARDS.dineCashBalance });
  })
);

export default router;
