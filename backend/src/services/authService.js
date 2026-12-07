import bcrypt from 'bcryptjs';
import prisma from '../config/prisma.js';
import ApiError from '../utils/ApiError.js';
import { signToken } from '../utils/jwt.js';

const SALT_ROUNDS = 12;

/** Public-safe representation of a user (never leaks passwordHash). */
export const toPublicUser = (user) => ({
  id: user.id,
  name: user.name,
  email: user.email,
  profileImage: user.profileImage || null,
  authProvider: user.authProvider,
  createdAt: user.createdAt,
});

/** Register a new local (email/password) user. */
export const registerUser = async ({ name, email, password }) => {
  const normalizedEmail = email.toLowerCase().trim();

  const existing = await prisma.user.findUnique({ where: { email: normalizedEmail } });
  if (existing) {
    throw ApiError.conflict('An account with this email already exists');
  }

  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

  const user = await prisma.user.create({
    data: {
      name: name.trim(),
      email: normalizedEmail,
      passwordHash,
      authProvider: 'LOCAL',
    },
  });

  const token = signToken({ sub: user.id });
  return { user: toPublicUser(user), token };
};

/** Authenticate a local user with email/password. */
export const loginUser = async ({ email, password }) => {
  const normalizedEmail = email.toLowerCase().trim();
  const user = await prisma.user.findUnique({ where: { email: normalizedEmail } });

  // Use a generic message to avoid leaking which accounts exist.
  if (!user || !user.passwordHash) {
    throw ApiError.unauthorized('Invalid email or password');
  }

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) {
    throw ApiError.unauthorized('Invalid email or password');
  }

  const token = signToken({ sub: user.id });
  return { user: toPublicUser(user), token };
};

/**
 * Find or create a user from a verified Google profile.
 * Handles: brand-new Google user, existing Google user, and linking a
 * Google login to an existing local account with the same email.
 */
export const findOrCreateGoogleUser = async ({ googleId, email, name, picture }) => {
  const normalizedEmail = email.toLowerCase().trim();

  let user = await prisma.user.findUnique({ where: { googleId } });
  if (user) {
    return finalizeGoogleUser(user);
  }

  // Link to an existing account with the same email if present.
  user = await prisma.user.findUnique({ where: { email: normalizedEmail } });
  if (user) {
    user = await prisma.user.update({
      where: { id: user.id },
      data: {
        googleId,
        profileImage: user.profileImage || picture || null,
        // Keep original authProvider unless it was purely local without a googleId.
        authProvider: user.authProvider === 'LOCAL' ? user.authProvider : 'GOOGLE',
      },
    });
    return finalizeGoogleUser(user);
  }

  // New Google-only user (no password).
  user = await prisma.user.create({
    data: {
      name: name || normalizedEmail.split('@')[0],
      email: normalizedEmail,
      googleId,
      profileImage: picture || null,
      authProvider: 'GOOGLE',
    },
  });
  return finalizeGoogleUser(user);
};

const finalizeGoogleUser = (user) => {
  const token = signToken({ sub: user.id });
  return { user: toPublicUser(user), token };
};
