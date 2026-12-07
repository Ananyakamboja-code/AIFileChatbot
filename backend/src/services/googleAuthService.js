import axios from 'axios';
import { config } from '../config/env.js';
import ApiError from '../utils/ApiError.js';

const GOOGLE_AUTH_URL = 'https://accounts.google.com/o/oauth2/v2/auth';
const GOOGLE_TOKEN_URL = 'https://oauth2.googleapis.com/token';
const GOOGLE_USERINFO_URL = 'https://openidconnect.googleapis.com/v1/userinfo';

/** Build the Google consent screen URL the browser should be redirected to. */
export const buildGoogleAuthUrl = (state) => {
  if (!config.google.enabled) {
    throw ApiError.internal('Google OAuth is not configured on the server');
  }
  const params = new URLSearchParams({
    client_id: config.google.clientId,
    redirect_uri: config.google.callbackUrl,
    response_type: 'code',
    scope: 'openid email profile',
    access_type: 'offline',
    prompt: 'select_account',
    ...(state ? { state } : {}),
  });
  return `${GOOGLE_AUTH_URL}?${params.toString()}`;
};

/** Exchange the authorization code for tokens, then fetch the user's profile. */
export const exchangeCodeForProfile = async (code) => {
  if (!config.google.enabled) {
    throw ApiError.internal('Google OAuth is not configured on the server');
  }

  let tokenRes;
  try {
    tokenRes = await axios.post(
      GOOGLE_TOKEN_URL,
      new URLSearchParams({
        code,
        client_id: config.google.clientId,
        client_secret: config.google.clientSecret,
        redirect_uri: config.google.callbackUrl,
        grant_type: 'authorization_code',
      }).toString(),
      { headers: { 'Content-Type': 'application/x-www-form-urlencoded' } },
    );
  } catch {
    throw ApiError.unauthorized('Failed to exchange Google authorization code');
  }

  const accessToken = tokenRes.data.access_token;
  if (!accessToken) {
    throw ApiError.unauthorized('Google did not return an access token');
  }

  let profileRes;
  try {
    profileRes = await axios.get(GOOGLE_USERINFO_URL, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
  } catch {
    throw ApiError.unauthorized('Failed to fetch Google profile');
  }

  const p = profileRes.data;
  if (!p.sub || !p.email) {
    throw ApiError.unauthorized('Incomplete Google profile');
  }

  return {
    googleId: p.sub,
    email: p.email,
    name: p.name,
    picture: p.picture,
  };
};
