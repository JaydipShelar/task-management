import { Request, Response, NextFunction } from 'express';
import { UserRepository } from '../repositories/UserRepository';

// Extend Express Request type to include userId
declare global {
  namespace Express {
    interface Request {
      userId?: string;
    }
  }
}

/**
 * Simple authentication middleware.
 * In production, use JWT or session-based authentication.
 * For this implementation, we use the user ID directly as the token.
 */
export async function authMiddleware(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  const authHeader = req.headers.authorization;

  if (!authHeader) {
    res.status(401).json({
      success: false,
      error: 'Authorization header required'
    });
    return;
  }

  const token = authHeader.replace('Bearer ', '');

  if (!token) {
    res.status(401).json({
      success: false,
      error: 'Invalid authorization format'
    });
    return;
  }

  try {
    // For simplicity, token is the user ID
    // In production, decode JWT and extract user ID
    const userRepository = new UserRepository();
    const user = await userRepository.findById(token);

    if (!user) {
      res.status(401).json({
        success: false,
        error: 'Invalid token'
      });
      return;
    }

    req.userId = user.id;
    next();
  } catch (error) {
    res.status(401).json({
      success: false,
      error: 'Authentication failed'
    });
  }
}
