import { config } from '../config/env.js';
import prisma from '../config/prisma.js';
import asyncHandler from '../utils/asyncHandler.js';
import ApiError from '../utils/ApiError.js';
import {
  registerUser,
  loginUser,
  toPublicUser,
  findOrCreateGoogleUser,
} from '../services/authService.js';
import {
  buildGoogleAuthUrl,
  exchangeCodeForProfile,
} from '../services/googleAuthService.js';

// Cookie options for the JWT. httpOnly prevents XSS token theft.
const cookieOptions = {
  httpOnly: true,
  secure: config.env === 'production',
  sameSite: config.env === 'production' ? 'none' : 'lax',
  maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
};

const setAuthCookie = (res, token) => res.cookie('token', token, cookieOptions);

export const register = asyncHandler(async (req, res) => {
  const { user, token } = await registerUser(req.body);
  setAuthCookie(res, token);
  res.status(201).json({ success: true, data: { user, token } });
});

export const login = asyncHandler(async (req, res) => {
  const { user, token } = await loginUser(req.body);
  setAuthCookie(res, token);
  res.json({ success: true, data: { user, token } });
});

export const logout = asyncHandler(async (req, res) => {
  res.clearCookie('token', { ...cookieOptions, maxAge: undefined });
  res.json({ success: true, message: 'Logged out' });
});

export const me = asyncHandler(async (req, res) => {
  const user = await prisma.user.findUnique({ where: { id: req.user.id } });
  if (!user) throw ApiError.unauthorized('User no longer exists');
  res.json({ success: true, data: { user: toPublicUser(user) } });
});

/** Redirect the browser to Google's consent screen. */
export const googleStart = asyncHandler(async (req, res) => {
  const url = buildGoogleAuthUrl();
  res.redirect(url);
});

/**
 * Google redirects back here with ?code=...
 * We exchange the code, create/find the user, set the cookie, and redirect
 * to the frontend with the token so SPA state can be initialized.
 */
export const googleCallback = asyncHandler(async (req, res) => {
  const { code, error } = req.query;
  const frontend = config.clientUrls[0];

  if (error || !code) {
    return res.redirect(`${frontend}/login?error=google_auth_failed`);
  }

  try {
    const profile = await exchangeCodeForProfile(code);
    const { user, token } = await findOrCreateGoogleUser(profile);
    setAuthCookie(res, token);
    // Pass token to frontend via query so it can store it (also set as cookie above).
    return res.redirect(`${frontend}/auth/callback?token=${encodeURIComponent(token)}`);
  } catch {
    return res.redirect(`${frontend}/login?error=google_auth_failed`);
  }
});
