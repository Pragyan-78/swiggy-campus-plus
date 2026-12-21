import express from 'express';
import crypto from 'crypto';
import { z } from 'zod';
import { env } from '../config/env.js';
import { DEMO_USER } from '../data/seedData.js';
import { repo } from '../services/repository.js';
import {
  signAuthToken,
  setAuthCookie,
  clearAuthCookie,
  generatePkcePair,
  getGoogleAuthUrl,
  exchangeGoogleCode,
  getGithubAuthUrl,
  exchangeGithubCode,
} from '../services/authService.js';
import { optionalAuth, requireAuth } from '../middleware/auth.js';
import { asyncHandler, validate } from '../middleware/errorHandler.js';

const router = express.Router();

// Returns available OAuth providers so UI dynamically activates live vs demo flows
router.get('/providers', (_req, res) => {
  res.json({
    google: { enabled: env.google.enabled, label: 'Continue with Google' },
    github: { enabled: env.github.enabled, label: 'Continue with GitHub' },
    swiggyMcp: {
      protocol: 'OAuth 2.1 + PKCE',
      mode: env.swiggyMcp.mode,
      buildersDocs: 'https://mcp.swiggy.com/builders',
    },
    demo: { enabled: env.enableDemoAuth, label: 'Continue as Campus Student (Demo)' },
  });
});

// Current session
router.get('/me', optionalAuth, (req, res) => {
  if (!req.user) return res.json({ authenticated: false, user: null });
  return res.json({ authenticated: true, user: req.user });
});

// Update campus & dietary preferences
const prefSchema = z.object({
  hostel: z.string().min(2).max(80).optional(),
  room: z.string().min(1).max(20).optional(),
  preferences: z
    .object({
      diet: z.enum(['all', 'veg', 'egg', 'non-veg']).optional(),
      dailyBudget: z.number().min(30).max(1000).optional(),
      highProtein: z.boolean().optional(),
      spiceLevel: z.enum(['mild', 'medium', 'spicy']).optional(),
      favoriteCuisines: z.array(z.string()).max(8).optional(),
    })
    .optional(),
});

router.patch(
  '/preferences',
  requireAuth,
  validate(prefSchema),
  asyncHandler(async (req, res) => {
    const updated = await repo.updateUser(req.user._id, req.body);
    res.json({ user: updated });
  })
);

// 1-click Demo Campus OAuth Login (for evaluators without Google keys configured)
router.post(
  '/demo',
  asyncHandler(async (req, res) => {
    if (!env.enableDemoAuth) {
      return res.status(403).json({ error: 'Demo authentication is disabled.' });
    }
    const name = typeof req.body?.name === 'string' && req.body.name.trim() ? req.body.name.trim() : DEMO_USER.name;
    const email = typeof req.body?.email === 'string' && req.body.email.includes('@') ? req.body.email.trim() : DEMO_USER.email;
    const user = await repo.upsertOAuthUser({
      name,
      email,
      avatar: name
        .split(' ')
        .map((w) => w[0])
        .join('')
        .slice(0, 2)
        .toUpperCase(),
      provider: 'demo',
      providerId: 'demo-campus',
    });
    const token = signAuthToken(user);
    setAuthCookie(res, token);
    res.json({ user, token, authMethod: 'demo-campus' });
  })
);

// Simulated Swiggy OAuth 2.1 + PKCE preview (demonstrates RFC 7636 PKCE handshake cleanly)
router.post(
  '/swiggy-pkce/init',
  asyncHandler(async (req, res) => {
    const pkce = generatePkcePair();
    res.cookie('sc_pkce_state', pkce.state, { httpOnly: true, sameSite: 'lax', maxAge: 300000 });
    res.json({
      authorizationEndpoint: 'https://mcp.swiggy.com/oauth/authorize',
      protocol: 'OAuth 2.1 + PKCE (S256)',
      codeChallenge: pkce.codeChallenge,
      codeChallengeMethod: 'S256',
      state: pkce.state,
      scope: 'food:read food:cart dineout:read',
      note: 'In production, redirects to Swiggy phone+OTP login and exchanges code + code_verifier for user-scoped Bearer token.',
    });
  })
);

// Complete simulated Swiggy OAuth 2.1 link for prototype demo
router.post(
  '/swiggy-pkce/complete',
  requireAuth,
  asyncHandler(async (req, res) => {
    const updated = await repo.updateUser(req.user._id, { swiggyLinked: true });
    res.json({ ok: true, user: updated, mcpScope: 'food:read food:cart dineout:read' });
  })
);

// Real Google OAuth 2.0 Authorization Code flow
router.get('/google', (_req, res) => {
  if (!env.google.enabled) {
    return res.status(501).json({
      error: 'Google OAuth is not configured yet. Set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in .env.',
    });
  }
  const state = crypto.randomBytes(16).toString('hex');
  res.cookie('sc_oauth_state', state, { httpOnly: true, sameSite: 'lax', maxAge: 300000 });
  return res.redirect(getGoogleAuthUrl(state));
});

router.get(
  '/google/callback',
  asyncHandler(async (req, res) => {
    const { code, state } = req.query;
    const expectedState = req.cookies?.sc_oauth_state;
    res.clearCookie('sc_oauth_state');
    if (!code || !state || state !== expectedState) {
      return res.redirect(`${env.clientUrl}/?authError=invalid_state`);
    }
    const profile = await exchangeGoogleCode(String(code));
    const user = await repo.upsertOAuthUser(profile);
    const token = signAuthToken(user);
    setAuthCookie(res, token);
    return res.redirect(`${env.clientUrl}/?auth=google_success`);
  })
);

// Real GitHub OAuth 2.0 Authorization Code flow
router.get('/github', (_req, res) => {
  if (!env.github.enabled) {
    return res.status(501).json({
      error: 'GitHub OAuth is not configured yet. Set GITHUB_CLIENT_ID and GITHUB_CLIENT_SECRET in .env.',
    });
  }
  const state = crypto.randomBytes(16).toString('hex');
  res.cookie('sc_oauth_state', state, { httpOnly: true, sameSite: 'lax', maxAge: 300000 });
  return res.redirect(getGithubAuthUrl(state));
});

router.get(
  '/github/callback',
  asyncHandler(async (req, res) => {
    const { code, state } = req.query;
    const expectedState = req.cookies?.sc_oauth_state;
    res.clearCookie('sc_oauth_state');
    if (!code || !state || state !== expectedState) {
      return res.redirect(`${env.clientUrl}/?authError=invalid_state`);
    }
    const profile = await exchangeGithubCode(String(code));
    const user = await repo.upsertOAuthUser(profile);
    const token = signAuthToken(user);
    setAuthCookie(res, token);
    return res.redirect(`${env.clientUrl}/?auth=github_success`);
  })
);

router.post('/logout', (_req, res) => {
  clearAuthCookie(res);
  res.json({ ok: true });
});

export default router;
