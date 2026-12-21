import express from 'express';
import { SEED_REWARDS } from '../data/campusExtras.js';
import { asyncHandler } from '../middleware/errorHandler.js';

const router = express.Router();

router.get(
  '/',
  asyncHandler(async (_req, res) => {
    res.json(SEED_REWARDS);
  })
);

export default router;
