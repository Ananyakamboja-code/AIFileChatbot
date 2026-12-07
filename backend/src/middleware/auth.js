import prisma from '../config/prisma.js';
import ApiError from '../utils/ApiError.js';
import { verifyToken } from '../utils/jwt.js';

/**
 * Authentication middleware.
 * Accepts a Bearer token in the Authorization header or an httpOnly `token` cookie.
 * Attaches the authenticated user (id, email, name) to req.user.
 */
export const requireAuth = async (req, res, next) => {
  try {
    let token;
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.slice(7);
    } else if (req.cookies && req.cookies.token) {
      token = req.cookies.token;
    }

    if (!token) {
      throw ApiError.unauthorized('Authentication required');
    }

    let decoded;
    try {
      decoded = verifyToken(token);
    } catch {
      throw ApiError.unauthorized('Invalid or expired token');
    }

    const user = await prisma.user.findUnique({
      where: { id: decoded.sub },
      select: { id: true, email: true, name: true, profileImage: true, authProvider: true },
    });

    if (!user) {
      throw ApiError.unauthorized('User no longer exists');
    }

    req.user = user;
    next();
  } catch (err) {
    next(err);
  }
};

export default requireAuth;
